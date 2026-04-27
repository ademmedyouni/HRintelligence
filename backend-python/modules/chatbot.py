import requests
import json
import re
import ast

OLLAMA_URL = "http://localhost:11434/api/generate"
MODEL = "mistral:7b"


def _call_llama(prompt: str, system: str = "") -> str:
    """Send a prompt to Llama3 via Ollama and return the response text."""
    payload = {
        "model": MODEL,
        "prompt": prompt,
        "system": system,
        "stream": False
    }
    try:
        response = requests.post(OLLAMA_URL, json=payload, timeout=120)
        response.raise_for_status()
        return response.json().get("response", "").strip()
    except requests.exceptions.ConnectionError:
        return "[ERROR: Ollama is not running. Please start it with: ollama serve]"
    except Exception as e:
        return f"[ERROR: {str(e)}]"


def _extract_json_array(text: str):
    """Parse the first top-level JSON-like array from model output."""
    start = text.find("[")
    if start == -1:
        return None

    in_str = False
    esc = False
    depth = 0
    for i, ch in enumerate(text[start:], start):
        if esc:
            esc = False
            continue
        if ch == "\\":
            esc = True
            continue
        if ch == '"':
            in_str = not in_str
        if not in_str:
            if ch == "[":
                depth += 1
            elif ch == "]":
                depth -= 1
                if depth == 0:
                    candidate = text[start : i + 1]
                    try:
                        arr = json.loads(candidate)
                        if isinstance(arr, list):
                            return arr
                    except Exception:
                        pass

                    cand = candidate.replace("\u201c", '"').replace("\u201d", '"')
                    cand = re.sub(r',\s*]', ']', cand)
                    try:
                        arr = json.loads(cand)
                        if isinstance(arr, list):
                            return arr
                    except Exception:
                        pass

                    try:
                        arr = json.loads(cand.replace("'", '"'))
                        if isinstance(arr, list):
                            return arr
                    except Exception:
                        pass

                    try:
                        val = ast.literal_eval(candidate)
                        if isinstance(val, (list, tuple)):
                            return list(val)
                    except Exception:
                        pass
    return None


def _clean_question(s: str) -> str:
    s = s.strip()
    s = re.sub(r'^\s*[\[\]\"\']+', '', s).strip()
    s = re.sub(r'[\[\]\"\']+\s*$', '', s).strip()
    s = re.sub(r'^[\d\s\.:\)\-]+', '', s).strip()
    s = re.sub(r'\s+', ' ', s).strip()
    return s


def _normalize_question_list(items: list, limit: int) -> list:
    cleaned = []
    seen = set()
    for item in items:
        if not isinstance(item, str):
            continue
        q = _clean_question(item)
        if not q:
            continue
        if "?" in q and not q.endswith("?"):
            q = q[: q.rfind("?") + 1]
        if not q.endswith("?"):
            q = f"{q}?"
        key = q.lower()
        if key in seen:
            continue
        seen.add(key)
        cleaned.append(q)
        if len(cleaned) >= limit:
            break
    return cleaned


def _parse_questions_from_raw(raw: str, n: int) -> list:
    """Extract up to `n` usable questions from raw LLM output."""
    arr = _extract_json_array(raw)
    if arr:
        cleaned = []
        for it in arr:
            if isinstance(it, str):
                cleaned.append(it)
            elif isinstance(it, dict):
                q = it.get("question") or it.get("text") or it.get("q")
                if isinstance(q, str):
                    cleaned.append(q)

        if len(cleaned) == 1:
            content = cleaned[0]
            lines = [l.strip() for l in re.split(r'\r?\n', content) if l.strip()]
            split_items = []
            for l in lines:
                l2 = re.sub(r'^[\d\s\.:\)\-]+', '', l).strip()
                if l2.endswith('?') or '?' in l2:
                    split_items.append(l2)
            if split_items:
                return _normalize_question_list(split_items, n)

        return _normalize_question_list(cleaned, n)

    quoted_matches = re.findall(r'"([^\"]{3,}?)"', raw)
    if quoted_matches:
        if quoted_matches[0].strip().startswith('['):
            inner = _extract_json_array(quoted_matches[0])
            if inner:
                return _normalize_question_list([x for x in inner if isinstance(x, str)], n)
        return _normalize_question_list(quoted_matches, n)

    lines = [l.strip() for l in raw.splitlines() if l.strip()]
    lines = [_clean_question(l) for l in lines]
    questions = [l for l in lines if l.endswith('?') or '?' in l]
    if questions:
        normalized = []
        for l in questions:
            if not l.endswith('?') and '?' in l:
                l = l[: l.rfind('?') + 1]
            normalized.append(l)
        return _normalize_question_list(normalized, n)

    if '[' in raw and ']' in raw:
        start = raw.find('[')
        end = raw.rfind(']')
        candidate = raw[start : end + 1]
        try:
            arr = json.loads(candidate)
            if isinstance(arr, list):
                return _normalize_question_list([x for x in arr if isinstance(x, str)], n)
        except Exception:
            try:
                val = ast.literal_eval(candidate)
                if isinstance(val, (list, tuple)):
                    return _normalize_question_list([x for x in list(val) if isinstance(x, str)], n)
            except Exception:
                pass

    last = raw.strip()[:1000]
    return _normalize_question_list([last], n)


def _build_fallback_questions(cv_text: str, job_description: str, count: int) -> list:
    """Deterministic fallback so the API can still return the requested count."""
    role_hint = _clean_question(job_description[:140]) or "this role"
    cv_hint = _clean_question(cv_text[:140]) or "your background"

    templates = [
        f"Which project in your background best matches {role_hint}, and what was your exact contribution?",
        f"What part of your experience best demonstrates readiness for {role_hint}?",
        f"Tell me about a difficult challenge related to {role_hint} and how you handled it.",
        f"Looking at {cv_hint}, what outcome are you most proud of and why?",
        f"Where do you see the biggest gap between your background and {role_hint}, and how would you close it quickly?",
        f"Which tools, methods, or decisions from your past work would you bring first into {role_hint}?",
        f"Describe a time you had to learn something quickly in order to deliver results relevant to {role_hint}.",
    ]
    return _normalize_question_list(templates, count)


def generate_questions(cv_text: str, job_description: str, n: int = 5) -> list:
    """Generate exactly `n` interview questions as reliably as possible."""
    n = max(1, min(int(n or 5), 15))

    system = (
        "You are an expert technical recruiter. Your task is to generate precise, "
        "insightful interview questions. Always respond ONLY with a valid JSON array "
        "of strings. No explanation, no preamble, no markdown."
    )
    prompt = f"""
You are screening a candidate for the following job:

--- JOB DESCRIPTION ---
{job_description}

--- CANDIDATE CV ---
{cv_text[:3000]}

Generate exactly {n} interview questions that:
1. Are tailored specifically to THIS candidate's background and the job requirements.
2. Mix technical depth questions with behavioral/situational ones.
3. Probe any gaps or interesting points you notice in the CV vs job requirements.
4. Are clear, professional, and open-ended.

Respond ONLY with a JSON array like:
["Question 1?", "Question 2?", "Question 3?", "Question 4?", "Question 5?"]
"""

    questions = _parse_questions_from_raw(_call_llama(prompt, system), n)
    if len(questions) >= n:
        return questions[:n]

    missing = n - len(questions)
    repair_prompt = f"""
You previously returned too few valid interview questions.

JOB DESCRIPTION:
{job_description}

CANDIDATE CV:
{cv_text[:3000]}

Already accepted questions:
{json.dumps(questions, ensure_ascii=False)}

Generate exactly {missing} additional UNIQUE interview questions that are different from the accepted ones.
Respond ONLY with a valid JSON array of strings.
"""
    repaired = _parse_questions_from_raw(_call_llama(repair_prompt, system), missing)
    questions = _normalize_question_list(questions + repaired, n)
    if len(questions) >= n:
        return questions[:n]

    fallback = _build_fallback_questions(cv_text, job_description, n)
    return _normalize_question_list(questions + fallback, n)


def _extract_json_object(text: str) -> dict | None:
    """
    Robustly extract the first complete JSON object from a string.
    Handles nested braces, truncated text, and markdown code fences.
    """
    # Strip markdown fences if present
    text = re.sub(r"```(?:json)?", "", text).strip()

    # Find the first '{' and walk to find its matching '}'
    start = text.find("{")
    if start == -1:
        return None

    depth = 0
    for i, ch in enumerate(text[start:], start):
        if ch == "{":
            depth += 1
        elif ch == "}":
            depth -= 1
            if depth == 0:
                candidate = text[start : i + 1]
                try:
                    return json.loads(candidate)
                except json.JSONDecodeError:
                    # Try to salvage by replacing smart quotes
                    candidate = candidate.replace("\u201c", '"').replace("\u201d", '"')
                    try:
                        return json.loads(candidate)
                    except json.JSONDecodeError:
                        return None
    return None


def evaluate_answer(question: str, answer: str, job_description: str) -> dict:
    """
    Use Llama3 to evaluate a candidate's answer.
    Returns: { "score": float, "feedback": str, "strengths": str, "improvements": str }
    """
    system = (
        "You are an expert technical recruiter. "
        "You MUST respond with ONLY a raw JSON object — no markdown, no code fences, "
        "no explanation before or after. Start your response with '{' and end with '}'."
    )
    prompt = f"""Evaluate the candidate answer below.

JOB CONTEXT: {job_description[:400]}

QUESTION: {question}

CANDIDATE ANSWER: {answer}

Score from 0.0 to 1.0 on: relevance, technical accuracy, clarity, concrete examples.

Reply with ONLY this JSON object, nothing else:
{{"score": 0.0, "feedback": "...", "strengths": "...", "improvements": "..."}}"""

    raw = _call_llama(prompt, system)

    # Attempt 1: full balanced-brace extraction
    result = _extract_json_object(raw)
    if result:
        try:
            result["score"] = max(0.0, min(1.0, float(result.get("score", 0.5))))
            # Ensure all required keys exist
            result.setdefault("feedback",     "No feedback provided.")
            result.setdefault("strengths",    "Not specified.")
            result.setdefault("improvements", "Not specified.")
            return result
        except (ValueError, TypeError):
            pass

    # Attempt 2: extract individual fields with regex fallback
    def extract_field(pattern, text, default="N/A"):
        m = re.search(pattern, text, re.DOTALL | re.IGNORECASE)
        return m.group(1).strip().strip('"').strip("'") if m else default

    score_match = re.search(r'"score"\s*:\s*([0-9.]+)', raw)
    score = float(score_match.group(1)) if score_match else 0.5
    score = max(0.0, min(1.0, score))

    return {
        "score":        score,
        "feedback":     extract_field(r'"feedback"\s*:\s*"([^"]+)"', raw, raw[:250]),
        "strengths":    extract_field(r'"strengths"\s*:\s*"([^"]+)"', raw, "N/A"),
        "improvements": extract_field(r'"improvements"\s*:\s*"([^"]+)"', raw, "N/A"),
    }


def compute_final_score(cv_score: float, answer_scores: list,
                         cv_weight: float = 0.4, chat_weight: float = 0.6) -> dict:
    """Compute the final combined score from CV + chatbot evaluations."""
    chatbot_score = sum(answer_scores) / len(answer_scores) if answer_scores else 0.0
    final = round((cv_score * cv_weight) + (chatbot_score * chat_weight), 4)
    return {
        "cv_score": round(cv_score, 4),
        "chatbot_score": round(chatbot_score, 4),
        "final_score": final,
        "cv_weight": cv_weight,
        "chat_weight": chat_weight,
        "total_questions": len(answer_scores),
    }
