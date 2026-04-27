from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List
import uvicorn

from modules.parser import extract_text_from_pdf_bytes
from modules.scorer import score_cv, rank_cvs
from modules.chatbot import generate_questions, evaluate_answer, compute_final_score

app = FastAPI(title="HRintelligence AI Service", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Models ─────────────────────────────────────────────────────────────────────

class ScoreCVRequest(BaseModel):
    cv_text: str
    job_description: str

class RankCVsRequest(BaseModel):
    cvs: dict
    job_description: str
    threshold: float = 0.4

class GenerateQuestionsRequest(BaseModel):
    cv_text: str
    job_description: str
    n: int = 5

class EvaluateAnswerRequest(BaseModel):
    question: str
    answer: str
    job_description: str

class ComputeFinalScoreRequest(BaseModel):
    cv_score: float
    answer_scores: List[float]
    cv_weight: float = 0.4
    chat_weight: float = 0.6

# ── Routes ─────────────────────────────────────────────────────────────────────

@app.get("/health")
def health_check():
    return {"status": "ok", "service": "HRintelligence AI"}

@app.post("/parse-cv")
async def parse_cv(file: UploadFile = File(...)):
    """Extract text from an uploaded PDF CV."""
    print(f"[parse-cv] Received file: {file.filename}, content_type: {file.content_type}")
    
    if not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are supported.")
    
    pdf_bytes = await file.read()
    print(f"[parse-cv] Read {len(pdf_bytes)} bytes")
    
    if len(pdf_bytes) == 0:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")
    
    text = extract_text_from_pdf_bytes(pdf_bytes)
    
    if text.startswith("[ERROR"):
        raise HTTPException(status_code=422, detail=text)
    
    if not text.strip():
        raise HTTPException(status_code=422, detail="Could not extract any text from this PDF. It may be scanned/image-based.")
    
    print(f"[parse-cv] Extracted {len(text)} chars from {file.filename}")
    return {"filename": file.filename, "text": text, "char_count": len(text)}

@app.post("/score-cv")
def score_single_cv(req: ScoreCVRequest):
    """Compute cosine similarity score between a CV and a job description."""
    score = score_cv(req.cv_text, req.job_description)
    return {"score": score}

@app.post("/rank-cvs")
def rank_all_cvs(req: RankCVsRequest):
    """Rank multiple CVs against a job description."""
    results = rank_cvs(req.cvs, req.job_description, req.threshold)
    return {"results": results, "total": len(results)}

@app.post("/generate-questions")
def gen_questions(req: GenerateQuestionsRequest):
    """Generate tailored interview questions for a candidate."""
    questions = generate_questions(req.cv_text, req.job_description, req.n)
    return {"questions": questions}

@app.post("/evaluate-answer")
def eval_answer(req: EvaluateAnswerRequest):
    """Evaluate a candidate's answer to an interview question."""
    result = evaluate_answer(req.question, req.answer, req.job_description)
    return result

@app.post("/compute-final-score")
def final_score(req: ComputeFinalScoreRequest):
    """Compute combined CV + interview score."""
    result = compute_final_score(req.cv_score, req.answer_scores, req.cv_weight, req.chat_weight)
    return result

if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
