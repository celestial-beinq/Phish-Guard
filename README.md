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

## Deploying

The Angular app goes on **Netlify**. Netlify can't run Python, so the Flask API goes on a Python host
(Render, Railway, Fly.io, a VPS, ...). Visitors only ever see the Netlify domain:

```
Browser ──► https://your-site.netlify.app
              ├── /        → Angular build (static files)
              └── /api/*   → edge function netlify/edge-functions/api-proxy.ts
                               adds X-PhishGuard-Proxy-Secret + visitor IP
                               └──► Flask API on its own host (answers 404 without the secret)
```

### 1. Generate a secret

```bash
python -c "import secrets; print(secrets.token_urlsafe(32))"
```

Keep it out of git. It goes in two places: the backend host and Netlify.

### 2. Backend (Flask)

- Root directory: `backend`
- Build command: `pip install -r requirements.txt`
- Start command: `gunicorn run:app --bind 0.0.0.0:$PORT --workers 1 --threads 8 --timeout 30` (also in `backend/Procfile`)
- Health check path: `/api/health`
- Environment variables:

| Variable | Value |
| --- | --- |
| `PHISHGUARD_PROXY_SECRET` | the secret from step 1 |

`backend/artifacts/model_artifacts.json` is committed, so no training is needed on the server.
Keep `--workers 1`: rate-limit counters live in memory, and several workers would each keep their own.

### 3. Frontend (Netlify)

Connect the repository; `netlify.toml` already sets the build command, publish folder and Node version.
Under **Site configuration → Environment variables**, add:

| Variable | Value |
| --- | --- |
| `PHISHGUARD_BACKEND_URL` | the backend's base URL, e.g. `https://phishguard-api.onrender.com` (no `/api`) |
| `PHISHGUARD_PROXY_SECRET` | the same secret |

Redeploy after changing them.

### 4. Check it

```bash
curl https://your-site.netlify.app/api/health                 # 200, through Netlify
curl -X POST https://<backend-host>/api/predict \
  -H "Content-Type: application/json" -d '{"url":"example.com"}'   # 404: direct calls are refused
```

### What not to do

- **No API keys in the Angular code.** Everything under `src/` is downloaded by every visitor. Secrets live only in the backend's and Netlify's environment variables.
- **Don't rely on CORS for protection.** It only stops other websites in a browser; `curl` and scripts ignore it. The proxy secret is what blocks direct calls. On Netlify the browser calls its own domain, so leave `PHISHGUARD_CORS_ORIGINS` unset.
- **Don't expose Flask's dev server.** Use gunicorn (above), never `python run.py` or `FLASK_DEBUG=true` in production, and never deploy without `PHISHGUARD_PROXY_SECRET`.
