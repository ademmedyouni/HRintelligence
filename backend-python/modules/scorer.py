from sentence_transformers import SentenceTransformer, util

# Load model once at import time (cached after first load)
MODEL_NAME = "all-MiniLM-L6-v2"
model = SentenceTransformer(MODEL_NAME)


def score_cv(cv_text: str, job_description: str) -> float:
    """
    Compute cosine similarity between a CV and a job description.
    Returns a float between 0 and 1.
    """
    embeddings = model.encode([cv_text, job_description], convert_to_tensor=True)
    similarity = util.cos_sim(embeddings[0], embeddings[1])
    return round(float(similarity), 4)


def rank_cvs(cvs: dict, job_description: str, threshold: float = 0.4) -> list:
    """
    Score and rank all CVs against the job description.

    Args:
        cvs: dict of { filename/name: cv_text }
        job_description: the job requirements text
        threshold: minimum score to be considered

    Returns:
        List of dicts sorted by score descending:
        [{ "name": ..., "score": ..., "text": ..., "selected": bool }, ...]
    """
    results = []
    for name, text in cvs.items():
        if not text or text.startswith("[ERROR"):
            continue
        score = score_cv(text, job_description)
        results.append({
            "name": name,
            "score": score,
            "text": text,
            "selected": score >= threshold
        })

    # Sort by score descending
    results.sort(key=lambda x: x["score"], reverse=True)
    return results