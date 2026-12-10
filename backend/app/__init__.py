"""Flask application factory for Tier 2 (Application Tier)."""

from pathlib import Path

from dotenv import load_dotenv

# Load optional settings from backend/.env (e.g. PHISHGUARD_CORS_ORIGINS) before config is read.
load_dotenv(Path(__file__).resolve().parent.parent / ".env")

from flask import Flask  # noqa: E402
from flask_cors import CORS

from app.config import CORS_ALLOWED_ORIGINS, MODEL_ARTIFACTS_PATH
from app.routes.model_routes import model_bp
from app.routes.predict_routes import predict_bp
from app.schemas.response_builder import error_response
from app.services.prediction_service import PredictionService


def create_app(artifacts_path: Path = MODEL_ARTIFACTS_PATH) -> Flask:
    app = Flask(__name__)
    CORS(app, resources={r"/api/*": {"origins": list(CORS_ALLOWED_ORIGINS)}})

    prediction_service = PredictionService(artifacts_path=artifacts_path)
    app.extensions["prediction_service"] = prediction_service

    app.register_blueprint(predict_bp)
    app.register_blueprint(model_bp)

    @app.errorhandler(404)
    def handle_not_found(_err):
        return error_response("Endpoint not found.", 404, code="NOT_FOUND")

    @app.errorhandler(500)
    def handle_internal_error(_err):
        return error_response(
            "An internal error occurred while processing the request.",
            500,
            code="INTERNAL_ERROR",
        )

    return app
