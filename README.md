# PhishGuard

**AI-Based Phishing Website Identification and Alert System Using Logistic Regression with Gradient Descent**

PhishGuard classifies website URLs as **Legitimate** (`0`) or **Phishing** (`1`) solely from 9 lexical URL properties—without fetching page HTML/JavaScript or querying external blacklists/WHOIS services—using a binary logistic regression classifier trained via manually implemented batch gradient descent in NumPy.

## Project Structure

- `src/app/` — **Presentation Tier** (Angular 21 SPA + TypeScript + Bootstrap 5)
  - `core/` — API services, domain models, URL validator, error interceptor, feature constants
  - `layout/` — Navbar and footer shell
  - `pages/` — `home`, `how-it-works` (methodology + evaluation results), `spot-the-phish` (quiz), `fraud-in-nigeria`, `scan-history`
  - `components/` — Reusable scanner, alert, probability gauge, feature breakdown, and evaluation chart components
  - `shared/` — Generic badges, empty states, and pipes
- `backend/` — **Application & Model Tiers** (Python 3 + Flask + NumPy + Pandas)
  - `app/` — Flask REST API (`POST /api/predict`, `POST /api/deep-scan`, `POST /api/classify`, `GET /api/health`, `GET /api/model/metrics`, `GET /api/model/parameters`)
  - `ml/` — Data cleaner (Algorithm 3.1), stratified splitter & scaler (Algorithm 3.3), manual batch gradient descent (Algorithm 3.4), evaluator (Algorithm 3.5)
  - `data/` — Raw PhiUSIIL dataset placement (`data/raw/`) and cleaned output (`data/processed/`)
  - `artifacts/` — Saved `model_artifacts.json` (`w`, `b`, `μ`, `σ`, metrics, cost history)
  - `tests/` — Pytest unit and API integration tests
- `docs/ARCHITECTURE.md` — Detailed mapping to Chapters 1–3 of the specification

## Quick Start

### 1. Frontend (Angular)

```bash
npm start
```

Runs the Angular dev server at `http://localhost:4200/` with `/api/*` proxied to `http://127.0.0.1:5000` via `proxy.conf.json`.

### 2. Backend & Model Training (Python 3)

1. Place `PhiUSIIL_Phishing_URL_Dataset.csv` in `backend/data/raw/`.
2. Install Python dependencies and train the model:

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
python train_model.py
python run.py
```

3. Run backend tests:

```bash
pytest
```
