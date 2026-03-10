# FinTelligence — AI Financial Analysis Platform

> 100% local, AI-powered financial analysis. Upload SEC filings, CSV exports, or scanned documents — get instant anomaly detection, metrics, and executive summaries via Ollama.

---

## Architecture

```
┌─────────────────────────────────────────────┐
│              Docker Compose                  │
│                                             │
│  ┌──────────┐  ┌──────────┐  ┌───────────┐ │
│  │ Next.js  │  │ FastAPI  │  │  Ollama   │ │
│  │ Frontend │→ │ Backend  │→ │  LLM Hub  │ │
│  │ :3000    │  │ :8000    │  │  :11434   │ │
│  └──────────┘  └──────────┘  └───────────┘ │
│                     │                       │
│              ┌──────┴──────┐               │
│              │   SQLite DB │               │
│              │  ChromaDB   │               │
│              └─────────────┘               │
└─────────────────────────────────────────────┘
```

## Tech Stack

| Layer       | Technology                                               |
|-------------|----------------------------------------------------------|
| Frontend    | Next.js 14, TypeScript, TailwindCSS, Framer Motion       |
| Charts      | Recharts                                                  |
| Backend     | Python 3.11, FastAPI, SQLAlchemy (SQLite)                |
| ML          | scikit-learn (Isolation Forest), Pandas, NumPy           |
| LLM Runtime | Ollama                                                    |
| Vector DB   | ChromaDB (local persistent)                              |
| Auth        | JWT + bcrypt                                             |
| OCR         | Tesseract (primary) + PaddleOCR (fallback)               |

## LLM Model Routing

| Task                     | Model                  |
|--------------------------|------------------------|
| Executive summaries      | `mistral:7b-instruct`  |
| Chat assistant           | `llama3:8b-instruct`   |
| Technical explanations   | `deepseek-llm:7b`      |

---

## Prerequisites

- Docker Desktop (with Compose v2)
- 16 GB RAM recommended (8 GB minimum)
- GPU optional — for GPU: uncomment `deploy` section in `docker-compose.yml`

---

## Quick Start

```bash
# 1. Clone the project
git clone <repo-url>
cd gayesahangay

# 2. Start everything (first run pulls LLM models — ~15 GB total)
docker compose up --build

# 3. Open the app
open http://localhost:3000
```

> **First run note:** The `model-init` service pulls `mistral:7b-instruct`, `llama3:8b-instruct`, and `deepseek-llm:7b` from Ollama. This can take 10–20 minutes depending on your connection. Subsequent starts are instant.

---

## Feature Walkthrough

### 1. Authentication
- Sign up / Log in at `http://localhost:3000`
- Passwords hashed with bcrypt, sessions managed via JWT

### 2. File Upload
- Drag-and-drop CSV, XLSX, JSON, PDF, or scanned images
- Real-time progress bar through the pipeline stages

### 3. Analysis Pipeline
```
Upload → OCR (if PDF/image) → Normalize DataFrame
       → Financial Metrics → Anomaly Detection
       → Chart Data → LLM Executive Summary
       → Index in ChromaDB
```

### 4. Dashboard
- Liquidity Ratio, Stress Score, Compliance Score, Anomaly Count
- Revenue trend chart, Anomaly distribution chart
- AI-generated executive summary

### 5. Reports Page
- Full history of all analyses
- Click any report for detailed view

### 6. AI Chat
- RAG-powered chat: select a report for context-aware answers
- Streaming responses from Llama3
- Suggested prompts for common queries

---

## Financial Metrics

| Metric           | Formula                                                     |
|------------------|-------------------------------------------------------------|
| Liquidity Ratio  | `current_assets / current_liabilities`                     |
| Debt Ratio       | `total_debt / total_assets`                                 |
| Revenue Growth   | `(period_last - period_first) / abs(period_first)`         |
| Stress Score     | `0.3×volatility + 0.3×debt_ratio + 0.2×liq_penalty`       |
| Compliance Score | Starts at 100, deducted for high debt, low liquidity, etc. |

## Anomaly Severity Rules

| Score Range   | Severity |
|---------------|----------|
| `< -0.2`      | HIGH     |
| `-0.2` to `-0.1` | MEDIUM |
| `≥ -0.1`      | LOW      |

---

## Project Structure

```
gayesahangay/
├── docker-compose.yml
├── backend/
│   ├── Dockerfile
│   ├── requirements.txt
│   ├── main.py
│   ├── data_pipeline.py
│   ├── models/
│   │   ├── database.py          # SQLAlchemy models
│   │   └── schemas.py           # Pydantic schemas
│   ├── routes/
│   │   ├── auth.py              # /api/auth/*
│   │   ├── analysis.py          # /api/analysis/*
│   │   └── reports.py           # /api/reports/*
│   └── services/
│       ├── llm_router.py        # Ollama model routing
│       ├── ocr_service.py       # Tesseract + PaddleOCR
│       ├── anomaly_detection.py # Isolation Forest
│       ├── financial_metrics.py # Deterministic metrics
│       └── rag_service.py       # ChromaDB RAG
├── frontend/
│   ├── Dockerfile
│   ├── package.json
│   ├── next.config.js
│   ├── tailwind.config.js
│   └── src/
│       ├── app/
│       │   ├── page.tsx          # Auth (login/signup)
│       │   ├── dashboard/        # Main dashboard
│       │   ├── reports/          # Reports list + detail
│       │   └── chat/             # AI chat interface
│       ├── components/
│       │   ├── Navbar.tsx
│       │   ├── FileUpload.tsx
│       │   ├── MetricsCard.tsx
│       │   ├── RevenueChart.tsx
│       │   └── AnomalyChart.tsx
│       └── lib/
│           ├── api.ts            # Axios + SSE client
│           └── auth.ts           # JWT helpers
└── data/
    └── example_financial_data.csv
```

---

## GPU Support

To enable GPU acceleration for Ollama, uncomment in `docker-compose.yml`:

```yaml
ollama:
  deploy:
    resources:
      reservations:
        devices:
          - driver: nvidia
            count: all
            capabilities: [gpu]
```

Requires NVIDIA Container Toolkit installed on the host.

---

## Development (without Docker)

### Backend
```bash
cd backend
pip install -r requirements.txt

# Set environment variables
export OLLAMA_HOST=http://localhost:11434
export JWT_SECRET=dev-secret

uvicorn main:app --reload
```

### Frontend
```bash
cd frontend
npm install

echo "NEXT_PUBLIC_API_URL=http://localhost:8000" > .env.local
npm run dev
```

### Ollama
```bash
# Install Ollama: https://ollama.ai
ollama serve &
ollama pull mistral:7b-instruct
ollama pull llama3:8b-instruct
ollama pull deepseek-llm:7b
```

---

## Supported File Formats

| Format | Method              |
|--------|---------------------|
| CSV    | Pandas read_csv     |
| XLSX   | Pandas read_excel   |
| JSON   | Pandas DataFrame    |
| PDF    | pdf2image + OCR     |
| Images | Tesseract/PaddleOCR |

---

## API Reference

| Method | Endpoint                       | Description              |
|--------|--------------------------------|--------------------------|
| POST   | `/api/auth/signup`             | Register new user        |
| POST   | `/api/auth/login`              | Get JWT token            |
| GET    | `/api/auth/me`                 | Current user info        |
| POST   | `/api/analysis/upload`         | Upload & analyze file    |
| GET    | `/api/analysis/status/{id}`    | Poll analysis progress   |
| POST   | `/api/analysis/chat`           | Streaming RAG chat       |
| GET    | `/api/reports/`                | List user reports        |
| GET    | `/api/reports/{id}`            | Get report detail        |
| DELETE | `/api/reports/{id}`            | Delete report            |

Interactive API docs: `http://localhost:8000/docs`

---

## License

MIT
