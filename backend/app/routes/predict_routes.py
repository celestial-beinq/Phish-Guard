"""Prediction REST endpoints (POST /api/predict, the opt-in POST /api/deep-scan, and
the network-free POST /api/classify used by the Spot the Phish quiz)."""

import time
from datetime import datetime, timezone
from urllib.parse import urlsplit

from flask import Blueprint, current_app, jsonify, request

from app.config import RATE_LIMIT_CLASSIFY, RATE_LIMIT_DEEP_SCAN, RATE_LIMIT_PREDICT
from app.extensions import limiter
from app.schemas.response_builder import error_response
from app.services.host_resolver import resolve_host
from app.services.page_extractor import extract_page_signals
from app.services.page_analyzer import analyze_page
from app.services.page_fetcher import fetch_page
from app.services.site_checker import check_site
from app.services.trusted_domains import find_trusted_domain
from app.services.url_validator import validate_url

predict_bp = Blueprint("predict", __name__, url_prefix="/api")


def _classify_request():
    """Shared steps: validate, check the site exists, run the URL model.

    Returns (result_dict, None) on success, or (None, flask_response) to send as is.
    """
    payload = request.get_json(silent=True)
    if not isinstance(payload, dict) or "url" not in payload:
        return None, error_response(
            "Request body must be JSON containing a 'url' field.",
            400,
            code="MISSING_URL",
        )

    validation = validate_url(payload.get("url"))
    if not validation.is_valid:
        return None, error_response(validation.error_message, 400, code="INVALID_URL")

    prediction_service = current_app.extensions["prediction_service"]
    if not prediction_service.is_loaded:
        return None, error_response(
            "Trained model parameters are not available yet. Run train_model.py first.",
            503,
            code="MODEL_NOT_LOADED",
        )

    started = time.perf_counter()
    host = (urlsplit(validation.normalized_url).hostname or "").lower()
    network = resolve_host(host)

    # Only classify websites that actually exist and answer.
    site = check_site(validation.normalized_url, network)
    if not site.exists:
        return None, (
            jsonify(
                {
                    "outcome": "not_found",
                    "url": payload["url"].strip(),
                    "normalizedUrl": validation.normalized_url,
                    "host": host,
                    "message": site.message,
                    "siteCheck": site.to_dict(),
                    "network": network,
                    "responseTimeMs": round((time.perf_counter() - started) * 1000, 3),
                    "checkedAt": datetime.now(timezone.utc).isoformat(),
                }
            ),
            200,
        )

    result = prediction_service.predict(payload["url"], validation.normalized_url)
    result["outcome"] = "classified"
    result["siteCheck"] = site.to_dict()
    result["network"] = network
    _apply_trusted_domain(result, host)
    return result, None


@predict_bp.post("/predict")
@limiter.limit(RATE_LIMIT_PREDICT)
def predict_url():
    result, early = _classify_request()
    if early is not None:
        return early
    return jsonify(result), 200


@predict_bp.post("/classify")
@limiter.limit(RATE_LIMIT_CLASSIFY)
def classify_url():
    """URL model only: no DNS lookup, existence check, page fetch or trusted-domain override.

    Used by the Spot the Phish quiz, whose example links are made up and do not exist, so
    /api/predict would reject them. Because nothing is fetched, the URL never leaves the server.
    """
    payload = request.get_json(silent=True)
    if not isinstance(payload, dict) or "url" not in payload:
        return error_response(
            "Request body must be JSON containing a 'url' field.", 400, code="MISSING_URL"
        )

    validation = validate_url(payload.get("url"))
    if not validation.is_valid:
        return error_response(validation.error_message, 400, code="INVALID_URL")

    prediction_service = current_app.extensions["prediction_service"]
    if not prediction_service.is_loaded:
        return error_response(
            "Trained model parameters are not available yet. Run train_model.py first.",
            503,
            code="MODEL_NOT_LOADED",
        )

    result = prediction_service.predict(payload["url"], validation.normalized_url)
    result["outcome"] = "classified"
    result["verdictSource"] = "model"
    return jsonify(result), 200


@predict_bp.post("/deep-scan")
@limiter.limit(RATE_LIMIT_DEEP_SCAN)
def deep_scan_url():
    """URL model + page download + free rules-based page analysis. Either flag makes it Unsafe."""
    started = time.perf_counter()
    result, early = _classify_request()
    if early is not None:
        return early

    page = fetch_page(result["normalizedUrl"])
    signals = extract_page_signals(page.html, page.final_url) if page.ok else None
    page_info = {
        "requestedUrl": page.requested_url,
        "finalUrl": page.final_url,
        "redirects": page.redirects,
        "httpStatus": page.status,
        "certificateValid": page.certificate_valid,
        "truncated": page.truncated,
        **(signals.to_dict() if signals else {}),
    }

    has_content = signals is not None and (signals.text.strip() or signals.forms)
    if not has_content:
        result["deepScan"] = {
            "status": "page_unavailable",
            "message": page.error
            or "The page returned no readable content (it may need JavaScript or block scanners).",
            "page": page_info,
            "analysis": None,
            "flaggedBy": ["url_model"] if result["predictedLabel"] == 1 else [],
        }
        result["responseTimeMs"] = round((time.perf_counter() - started) * 1000, 3)
        return jsonify(result), 200

    analysis = analyze_page(result["normalizedUrl"], page, signals)

    flagged_by = []
    if result["predictedLabel"] == 1:
        flagged_by.append("url_model")
    if analysis["verdict"] == "phishing":
        flagged_by.append("page_analysis")
        if result["predictedLabel"] == 0:
            result["predictedClass"] = "Phishing"
            result["predictedLabel"] = 1
            result["verdictSource"] = "page_analysis"
            brand = analysis["impersonatedBrand"]
            brand = f" pretending to be {brand}" if brand else ""
            result["message"] = (
                f"Warning: the page itself looks like a phishing page{brand}. "
                "Do not enter credentials, card details, or one-time passwords."
            )

    result["deepScan"] = {
        "status": "analyzed",
        "message": analysis["summary"],
        "page": page_info,
        "analysis": analysis,
        "flaggedBy": flagged_by,
    }
    result["responseTimeMs"] = round((time.perf_counter() - started) * 1000, 3)
    return jsonify(result), 200


def _apply_trusted_domain(result: dict, host: str) -> None:
    """Mark well-known websites as safe, keeping the model's own score for reference."""
    match = find_trusted_domain(host)
    result["modelPredictedClass"] = result["predictedClass"]
    result["trustedDomain"] = match.to_dict() if match else None
    result["verdictSource"] = "trusted_domain" if match else "model"
    if match is None:
        return

    result["predictedClass"] = "Legitimate"
    result["predictedLabel"] = 0
    result["message"] = (
        f"{match.domain} is a well-known website (#{match.rank:,} on the Tranco list of the "
        "world's most visited sites), so it is treated as safe. Still check the spelling of "
        "the domain carefully: look-alike addresses are a common phishing trick."
    )
