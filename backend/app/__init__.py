"""Flask application factory for Tier 2 (Application Tier)."""

from pathlib import Path

from dotenv import load_dotenv

# Load optional settings from backend/.env (e.g. PHISHGUARD_CORS_ORIGINS) before config is read.
load_dotenv(Path(__file__).resolve().parent.parent / ".env")

from flask import Flask, request  # noqa: E402
from flask_cors import CORS
from werkzeug.middleware.proxy_fix import ProxyFix

from app.config import (
    CORS_ALLOWED_ORIGINS,
    EXPOSE_MODEL_INFO,
    PROXY_SECRET,
    MODEL_ARTIFACTS_PATH,
    RATE_LIMIT_DEFAULT,
    RATE_LIMIT_STORAGE_URI,
    TRUSTED_PROXY_COUNT,
)
from app.extensions import has_valid_proxy_secret, limiter
from app.routes.model_routes import model_bp
from app.routes.predict_routes import predict_bp
from app.schemas.response_builder import error_response
from app.services.prediction_service import PredictionService


def create_app(artifacts_path: Path = MODEL_ARTIFACTS_PATH) -> Flask:
    app = Flask(__name__)
    if TRUSTED_PROXY_COUNT > 0:
        app.wsgi_app = ProxyFix(app.wsgi_app, x_for=TRUSTED_PROXY_COUNT)

    app.config.update(
        RATELIMIT_DEFAULT=RATE_LIMIT_DEFAULT,
        RATELIMIT_STORAGE_URI=RATE_LIMIT_STORAGE_URI,
        RATELIMIT_HEADERS_ENABLED=True,
        EXPOSE_MODEL_INFO=EXPOSE_MODEL_INFO,
        PROXY_SECRET=PROXY_SECRET,
    )
    limiter.init_app(app)
    CORS(app, resources={r"/api/*": {"origins": list(CORS_ALLOWED_ORIGINS)}})

    prediction_service = PredictionService(artifacts_path=artifacts_path)
    app.extensions["prediction_service"] = prediction_service

    @app.before_request
    def require_proxy_secret():
        """With PHISHGUARD_PROXY_SECRET set, only the Netlify proxy can use the API.

        /api/health stays open for the host's health checks. Anything else without
        the secret gets the same 404 as an unknown route.
        """
        if not app.config.get("PROXY_SECRET"):
            return None
        if not request.path.startswith("/api/") or request.path == "/api/health":
            return None
        if has_valid_proxy_secret():
            return None
        return error_response("Endpoint not found.", 404, code="NOT_FOUND")

    app.register_blueprint(predict_bp)
    app.register_blueprint(model_bp)

    @app.errorhandler(404)
    def handle_not_found(_err):
        return error_response("Endpoint not found.", 404, code="NOT_FOUND")

    @app.errorhandler(429)
    def handle_rate_limited(err):
        response, status = error_response(
            "Too many requests. Please wait a minute and try again.",
            429,
            code="RATE_LIMITED",
        )
        # Keep Retry-After and the X-RateLimit-* headers Flask-Limiter attached.
        if getattr(err, "response", None) is not None:
            for name, value in err.response.headers.items():
                if name.lower() == "retry-after" or name.lower().startswith("x-ratelimit"):
                    response.headers[name] = value
        return response, status

    @app.errorhandler(500)
    def handle_internal_error(_err):
        return error_response(
            "An internal error occurred while processing the request.",
            500,
            code="INTERNAL_ERROR",
        )

    return app
