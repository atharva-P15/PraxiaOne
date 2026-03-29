# PraxiaOne

Preventive health intelligence platform: structured health data → **MED-BERT–style risk prediction** (PubMed-BERT) → **Gemini** explanations and weekly actions. Stack: **FastAPI**, **MongoDB**, **React**, **Material UI**, **Recharts**.

## Prerequisites

- Python 3.10+
- Node.js 18+
- MongoDB running locally (or set `MONGODB_URI`)
- Optional: `GEMINI_API_KEY` for live Gemini text (otherwise a built-in fallback summary is used)
- Optional: install `requirements-ai.txt` for PyTorch + transformers; internet on first run downloads PubMed-BERT weights. Without it, risk modulation uses a deterministic fallback embedding.

## Backend

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate          # Windows
pip install -r requirements.txt
pip install -r requirements-ai.txt
copy .env.example .env        # edit JWT_SECRET, MONGODB_URI, GEMINI_API_KEY
```

Run:

```bash
uvicorn main:app --reload
```

API: `http://127.0.0.1:8000` — OpenAPI docs at `/docs`.

### Environment variables

| Variable | Description |
|----------|-------------|
| `MONGODB_URI` | MongoDB connection string (default `mongodb://localhost:27017`) |
| `DATABASE_NAME` | Database name (default `praxiaone_db`) |
| `JWT_SECRET` | Secret for signing JWTs (change in production) |
| `GEMINI_API_KEY` | Google AI Studio key for Gemini |
| `UPLOADS_DIR` | Folder for uploaded clinical files (default `uploads`) |

### MongoDB collections

- `users` — accounts (bcrypt password hash)
- `lab_results` — manual lab entries
- `medical_records` — uploaded PDF/images metadata + path
- `weekly_actions` — weekly preventive tasks
- `ai_insights` — stored risk scores + Gemini summary
- `health_metrics` — optional vitals time series (`POST /metrics/log`)

## Frontend

```bash
cd frontend
npm install
npm start
```

App runs at `http://localhost:3000` with Vite dev server proxying API routes to the backend.

Optional: set `VITE_API_URL` if the API is not proxied (e.g. production build pointing to `https://api.example.com`).

## AI pipeline

1. **MED-BERT layer** (`ai_engine/medbert_model.py`): biomedical BERT (`microsoft/BiomedNLP-PubMedBERT-base-uncased-abstract-fulltext`) encodes a text summary built from labs and profile; `risk_predictor.py` combines clinical heuristics with embedding-based modulation.
2. **Gemini** (`ai_engine/gemini_explainer.py`): turns risk scores into narrative summary and bullet recommendations (`POST /ai/generate-insights`). Weekly actions for the current week are refreshed from those bullets.

## API summary

| Method | Path | Auth |
|--------|------|------|
| POST | `/auth/register` | No |
| POST | `/auth/login-json` | No |
| POST | `/auth/login` | No (OAuth2 form) |
| GET | `/auth/me` | Yes |
| GET | `/dashboard` | Yes |
| POST | `/labs/add` | Yes |
| GET | `/labs` | Yes |
| POST | `/records/upload` | Yes |
| GET | `/records` | Yes |
| GET | `/records/{id}/file` | Yes |
| DELETE | `/records/{id}` | Yes |
| POST | `/ai/generate-insights` | Yes |
| GET | `/actions` | Yes |
| POST | `/actions/update` | Yes |
| POST | `/metrics/log` | Yes |

## Security notes

- Passwords hashed with **bcrypt** via Passlib.
- **JWT** bearer tokens on protected routes.
- Validate inputs with Pydantic; restrict upload types and size.

## Project layout

```
praxiaone/
├── backend/
│   ├── main.py
│   ├── database.py
│   ├── models.py
│   ├── deps.py
│   ├── ai_engine/
│   └── routers/
├── frontend/
│   └── src/
└── README.md
```
