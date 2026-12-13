"""Model evaluation, learned parameters, and health endpoints."""

from datetime import datetime, timezone
from flask import Blueprint, current_app, jsonify

from app.schemas.response_builder import error_response

model_bp = Blueprint("model", __name__, url_prefix="/api")


def _model_info_hidden():
    """404 (same as an unknown route) unless PHISHGUARD_EXPOSE_MODEL_INFO is on."""
    if current_app.config.get("EXPOSE_MODEL_INFO"):
        return None
    return error_response("Endpoint not found.", 404, code="NOT_FOUND")


@model_bp.get("/health")
def health_check():
    prediction_service = current_app.extensions["prediction_service"]
    loaded = prediction_service.is_loaded
    return (
        jsonify(
            {
                "status": "ok",
                "service": "PhishGuard Flask API",
                "modelLoaded": loaded,
                "timestamp": datetime.now(timezone.utc).isoformat(),
            }
        ),
        200,
    )


@model_bp.get("/model/metrics")
def get_model_metrics():
    if (hidden := _model_info_hidden()) is not None:
        return hidden
    prediction_service = current_app.extensions["prediction_service"]
    if not prediction_service.is_loaded:
        return error_response(
            "Model metrics unavailable until the model is trained.",
            503,
            code="MODEL_NOT_LOADED",
        )
    return jsonify(prediction_service.artifacts.metrics_payload), 200


@model_bp.get("/model/parameters")
def get_model_parameters():
    if (hidden := _model_info_hidden()) is not None:
        return hidden
    prediction_service = current_app.extensions["prediction_service"]
    if not prediction_service.is_loaded:
        return error_response(
            "Model parameters unavailable until the model is trained.",
            503,
            code="MODEL_NOT_LOADED",
        )
    return jsonify(prediction_service.artifacts.parameters_payload), 200
