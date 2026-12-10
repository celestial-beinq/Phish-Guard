"""Prediction REST endpoint (POST /api/predict)."""

import time
from datetime import datetime, timezone
from urllib.parse import urlsplit

from flask import Blueprint, current_app, jsonify, request

from app.schemas.response_builder import error_response
from app.services.host_resolver import resolve_host
from app.services.site_checker import check_site
from app.services.trusted_domains import find_trusted_domain
from app.services.url_validator import validate_url

predict_bp = Blueprint("predict", __name__, url_prefix="/api")


@predict_bp.post("/predict")
def predict_url():
    payload = request.get_json(silent=True)
    if not isinstance(payload, dict) or "url" not in payload:
        return error_response(
            "Request body must be JSON containing a 'url' field.",
            400,
            code="MISSING_URL",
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

    started = time.perf_counter()
    host = (urlsplit(validation.normalized_url).hostname or "").lower()
    network = resolve_host(host)

    # Only classify websites that actually exist and answer.
    site = check_site(validation.normalized_url, network)
    if not site.exists:
        return jsonify(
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
        ), 200

    result = prediction_service.predict(payload["url"], validation.normalized_url)
    result["outcome"] = "classified"
    _apply_trusted_domain(result, host)
    result["siteCheck"] = site.to_dict()
    result["network"] = network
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
