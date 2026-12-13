# PhishGuard System Architecture

This repository implements the three-tier architecture defined in Chapter 3 (Section 3.5, Figure 3.3) of the project specification: **AI-Based Phishing Website Identification and Alert System Using Logistic Regression with Gradient Descent**.

## Three-Tier Structure

| Tier | Folder | Technologies | Responsibility |
| --- | --- | --- | --- |
| **Presentation Tier** | `src/app/` | Angular 21, TypeScript, HTML5, CSS3, Bootstrap 5 | URL submission & pre-validation, REST calls, classification alert display, feature log-odds breakdown, evaluation results (in How it works), Spot the Phish quiz, session scan history |
| **Application Tier** | `backend/app/` | Python 3, Flask REST API | Server-side URL validation, lexical feature extraction (Algorithm 3.2), z-score standardization (Eq. 3.16), sigmoid inference & threshold check (`τ = 0.5`) |
| **Model & Data Tier** | `backend/ml/`, `backend/data/`, `backend/artifacts/` | Python 3, NumPy, Pandas | PhiUSIIL cleaning (Algorithm 3.1), stratified 80/20 split & train-only scaling (Algorithm 3.3), manual batch gradient descent (Algorithm 3.4), evaluation metrics (Algorithm 3.5), saved parameters (`w, b, μ, σ`) |

## Presentation Tier (`src/app/`) Breakdown

- **`core/`**: Singleton HTTP service (`phishing-api.service.ts`), Signal-based session history (`scan-history.service.ts`), HTTP error interceptor (`api-error.interceptor.ts`), TypeScript API interfaces (`models/`), client URL validator (`url-validator.util.ts`), and lexical feature metadata (`feature-definitions.ts`).
- **`layout/`**: Persistent application shell (`navbar/`, `footer/`).
- **`pages/`**: Lazy-loaded route views:
  - `home/` — Main URL identification & alert workspace (FR1–FR7).
  - `how-it-works/` — Methodology, plus a "How well it performs" section (Algorithm 3.5): evaluation metrics, confusion matrix, gradient descent cost curve, and learned parameters (`w, b, μ, σ`). The former `/analytics` route redirects here.
  - `spot-the-phish/` — Quiz: visitors judge 10 example links, then see the URL model's live verdict (via `POST /api/classify`) and the clues for each.
  - `how-it-works/` — Interactive reference for RFC 3986 URL anatomy, the 9 lexical features, mathematical formulation, and study scope/limitations.
  - `scan-history/` — Browser-persisted session audit log with filtering and re-scan support.
- **`components/`**: Reusable domain widgets (`url-input-form`, `classification-alert`, `probability-gauge`, `url-anatomy-viewer`, `feature-breakdown`, `confusion-matrix-card`, `metrics-summary-grid`, `cost-curve-chart`, `weights-table`).
- **`shared/`**: Cross-cutting UI primitives (`status-badge`, `empty-state`) and pipes (`percent-format`).

## REST API Contract

- `POST /api/predict` — Body `{ "url": "..." }` → validates URL, extracts `x1..x9`, standardizes with `μ, σ`, computes `ŷ = σ(wᵀx' + b)`, returns prediction (`Phishing` / `Legitimate`), probability, alert message, caution note, URL anatomy, and per-feature contributions.
- `POST /api/classify` — Body `{ "url": "..." }` → the URL model only: no DNS lookup, existence check, page fetch or known-websites override. Used by the Spot the Phish quiz, whose example links are made up.
- `GET /api/health` — Returns service health and whether trained `model_artifacts.json` is loaded.
- `GET /api/model/metrics` — Returns confusion matrix (`TP, FP, FN, TN`) and metrics (Accuracy, Precision, Recall, F1, Specificity, FPR, FNR).
- `GET /api/model/parameters` — Returns learned weights `w1..w9`, bias `b`, train `μ, σ`, hyperparameters, and cost history `J^(t)`.
- Both `/api/model/*` endpoints are off by default and return `404` like an unknown route; set `PHISHGUARD_EXPOSE_MODEL_INFO=true` to serve them. When they are off, the How it works page hides its Performance section.
