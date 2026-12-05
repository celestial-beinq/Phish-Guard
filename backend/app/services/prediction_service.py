"""URL classification service implementing Algorithm 3.6 and Equations 3.17-3.21."""

from dataclasses import dataclass
from datetime import datetime, timezone
import json
from pathlib import Path
import time
import numpy as np

from app.config import DECISION_THRESHOLD, FEATURE_METADATA
from app.services.feature_extractor import extract_url_details
from app.services.feature_scaler import standardize_vector


def sigmoid_scalar(z: float) -> float:
    """Numerically stable sigmoid function (Equation 2.7)."""
    if z >= 0:
        return float(1.0 / (1.0 + np.exp(-z)))
    exp_z = float(np.exp(z))
    return float(exp_z / (1.0 + exp_z))


@dataclass
class LoadedModelArtifacts:
    weights: np.ndarray
    bias: float
    mean: np.ndarray
    std_dev: np.ndarray
    threshold: float
    metrics_payload: dict
    parameters_payload: dict


class PredictionService:
    """Loads saved model parameters (w, b, μ, σ) and classifies submitted URLs."""

    def __init__(self, artifacts_path: Path) -> None:
        self.artifacts_path = artifacts_path
        self.artifacts: LoadedModelArtifacts | None = None
        self.load_artifacts()

    def load_artifacts(self) -> bool:
        if not self.artifacts_path.exists():
            self.artifacts = None
            return False

        with self.artifacts_path.open("r", encoding="utf-8") as fh:
            raw = json.load(fh)

        self.artifacts = LoadedModelArtifacts(
            weights=np.array(raw["model"]["weights"], dtype=np.float64),
            bias=float(raw["model"]["bias"]),
            mean=np.array(raw["scaler"]["mean"], dtype=np.float64),
            std_dev=np.array(raw["scaler"]["stdDev"], dtype=np.float64),
            threshold=float(raw["model"].get("threshold", DECISION_THRESHOLD)),
            metrics_payload=raw["evaluation"],
            parameters_payload=raw["parametersSummary"],
        )
        return True

    @property
    def is_loaded(self) -> bool:
        return self.artifacts is not None

    def predict(self, raw_url: str, normalized_url: str) -> dict:
        if self.artifacts is None:
            raise RuntimeError(
                "Trained model artifacts are not loaded. Run backend/train_model.py first."
            )

        started = time.perf_counter()
        details = extract_url_details(normalized_url)
        scaled = standardize_vector(
            details.feature_vector, self.artifacts.mean, self.artifacts.std_dev
        )

        z = float(np.dot(self.artifacts.weights, scaled) + self.artifacts.bias)
        probability = sigmoid_scalar(z)
        predicted_label = 1 if probability >= self.artifacts.threshold else 0
        predicted_class = "Phishing" if predicted_label == 1 else "Legitimate"

        if predicted_label == 1:
            message = (
                "Warning: This URL exhibits lexical traits commonly associated with phishing "
                "websites. Do not enter credentials, card details, or one-time passwords."
            )
        else:
            message = (
                "This URL appears legitimate based on its lexical structure. Verify the sender "
                "and domain carefully before submitting sensitive information."
            )

        caution_note = (
            "Advisory prediction based on URL lexical properties only, not a guarantee of safety."
        )

        feature_rows = []
        for idx, (symbol, key, name) in enumerate(FEATURE_METADATA):
            raw_val = float(details.feature_vector[idx])
            std_val = float(scaled[idx])
            weight_val = float(self.artifacts.weights[idx])
            feature_rows.append(
                {
                    "symbol": symbol,
                    "key": key,
                    "name": name,
                    "rawValue": raw_val,
                    "standardizedValue": std_val,
                    "weight": weight_val,
                    "contribution": weight_val * std_val,
                }
            )

        elapsed_ms = (time.perf_counter() - started) * 1000.0

        return {
            "url": raw_url.strip(),
            "normalizedUrl": details.normalized_url,
            "predictedClass": predicted_class,
            "predictedLabel": predicted_label,
            "probability": probability,
            "linearScore": z,
            "threshold": self.artifacts.threshold,
            "message": message,
            "cautionNote": caution_note,
            "anatomy": details.anatomy,
            "features": feature_rows,
            "matchedKeywords": details.matched_keywords,
            "responseTimeMs": round(elapsed_ms, 3),
            "checkedAt": datetime.now(timezone.utc).isoformat(),
        }
