# HRintelligence

HRintelligence is a MERN + Python AI recruitment platform for screening CVs, generating interview questions, evaluating answers, and ranking candidates.

## Tech Stack

- Frontend: React 18, Vite, Tailwind CSS
- Backend API: Node.js, Express, Mongoose
- AI Service: FastAPI
- Database: MongoDB
- LLM runtime: Ollama with `mistral:7b`
- CV scoring: `sentence-transformers` with `all-MiniLM-L6-v2`

## Main Features

- Create and manage job posts
- Upload and parse PDF CVs
- Score CVs against a job description
- Shortlist candidates by threshold
- Generate tailored interview questions with AI
- Evaluate interview answers
- Compute final candidate rankings

## Project Structure

```text
cv_mern_project/
├── frontend/         # React dashboard
├── backend-node/     # Express + MongoDB API
├── backend-python/   # FastAPI AI service
└── README.md
```

## Ports

- Frontend: `3000`
- Node API: `5000`
- Python AI service: `8000`
- MongoDB: `27017`
- Ollama: `11434`

## Prerequisites

- Node.js 18+
- Python 3.10+
- MongoDB running locally
- Ollama installed and running
- Ollama model pulled:

```bash
ollama pull mistral:7b
```

## Setup

### 1. Python AI service

```bash
cd backend-python
pip install -r requirements.txt
python main.py
```

Runs at `http://localhost:8000`

### 2. Node API

Create `backend-node/.env` from `backend-node/.env.example`.

Example:

```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/cv_filter
AI_SERVICE_URL=http://localhost:8000
CLIENT_URL=http://localhost:3000
```

Then run:

```bash
cd backend-node
npm install
npm run dev
```

Runs at `http://localhost:5000`

### 3. Frontend

```bash
cd frontend
npm install
npm run dev
```

Runs at `http://localhost:3000`

## Architecture

```text
React Frontend (3000)
        |
        v
Node / Express API (5000) ----> MongoDB
        |
        v
FastAPI AI Service (8000)
        |
        v
Ollama / mistral:7b (11434)
```

## API Overview

### Node API

- `GET /api/health`
- `GET /api/jobs`
- `POST /api/jobs`
- `GET /api/jobs/:id`
- `PUT /api/jobs/:id`
- `DELETE /api/jobs/:id`
- `PATCH /api/jobs/:id/archive`
- `GET /api/cvs/:jobId`
- `POST /api/cvs/:jobId/upload`
- `DELETE /api/cvs/:jobId/:filename`
- `POST /api/interviews/:jobId/generate-questions`
- `POST /api/interviews/:jobId/submit`
- `GET /api/interviews/:jobId/results`

### Python AI API

- `GET /health`
- `POST /parse-cv`
- `POST /score-cv`
- `POST /rank-cvs`
- `POST /generate-questions`
- `POST /evaluate-answer`
- `POST /compute-final-score`

## Current Workflow

1. Create a job post with title, description, and threshold.
2. Upload PDF CVs for that job.
3. Parse and score each CV through the Python service.
4. Shortlist candidates above threshold.
5. Generate AI interview questions for a shortlisted candidate.
6. Submit answers for evaluation.
7. Review final rankings.

## Notes

- CV uploads are PDF-only.
- The frontend proxies `/api` requests to the Node backend during development.
- Ollama response quality can vary, so the question generator includes retries and fallbacks.

## Build

Frontend production build:

```bash
cd frontend
npm run build
```

## GitHub Push

If this folder is not already a Git repository:

```bash
git init
git add .
git commit -m "Initial commit"
```

Create an empty repository on GitHub, then connect it:

```bash
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO.git
git push -u origin main
```

If the repo is already connected to GitHub:

```bash
git add .
git commit -m "Update README and rebrand to HRintelligence"
git push
```

## Optional GitHub Authentication

If GitHub asks for authentication, use one of these:

### Option 1: GitHub Desktop

- Open the folder in GitHub Desktop
- Sign in
- Commit and push from the app

### Option 2: Personal Access Token

- Create a GitHub Personal Access Token
- Use it instead of your password when Git asks

### Option 3: SSH

- Generate an SSH key
- Add the public key to GitHub
- Use an SSH remote like:

```bash
git remote add origin git@github.com:YOUR_USERNAME/YOUR_REPO.git
```
