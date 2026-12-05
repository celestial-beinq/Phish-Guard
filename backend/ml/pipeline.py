"""End-to-end training pipeline linking Algorithms 3.1 through 3.5."""

from datetime import datetime, timezone
import json
from pathlib import Path
import numpy as np

from app.config import (
    ARTIFACTS_DIR,
    CLEANED_DATASET_PATH,
    DATA_PROCESSED_DIR,
    DECISION_THRESHOLD,
    DEFAULT_DATASET_PATH,
    DEFAULT_L2_LAMBDA,
    DEFAULT_LEARNING_RATE,
    DEFAULT_MAX_EPOCHS,
    DEFAULT_TOLERANCE,
    FEATURE_METADATA,
    MODEL_ARTIFACTS_PATH,
    RANDOM_SEED,
    TRAIN_RATIO,
)
from app.services.feature_extractor import extract_features_vector
from ml.data_cleaner import load_and_clean_dataset
from ml.data_splitter import stratified_split_and_standardize
from ml.evaluator import evaluate_predictions
from ml.logistic_regression import ManualLogisticRegression


def _downsample_cost_history(cost_history: list, max_points: int = 200) -> list[dict]:
    if len(cost_history) <= max_points:
        return [{"epoch": pt.epoch, "cost": round(pt.cost, 6)} for pt in cost_history]
    indices = np.linspace(0, len(cost_history) - 1, num=max_points, dtype=int)
    return [
        {"epoch": cost_history[idx].epoch, "cost": round(cost_history[idx].cost, 6)}
        for idx in indices
    ]


def run_training_pipeline(
    dataset_path: Path = DEFAULT_DATASET_PATH,
    artifacts_path: Path = MODEL_ARTIFACTS_PATH,
    learning_rate: float = DEFAULT_LEARNING_RATE,
    max_epochs: int = DEFAULT_MAX_EPOCHS,
    tolerance: float = DEFAULT_TOLERANCE,
    l2_lambda: float = DEFAULT_L2_LAMBDA,
    reverse_phiusiil_labels: bool = True,
) -> dict:
    cleaned = load_and_clean_dataset(
        csv_path=dataset_path,
        reverse_phiusiil_labels=reverse_phiusiil_labels,
    )

    DATA_PROCESSED_DIR.mkdir(parents=True, exist_ok=True)
    cleaned.to_csv(CLEANED_DATASET_PATH, index=False)

    feature_matrix = np.vstack(
        [extract_features_vector(url) for url in cleaned["url"].tolist()]
    )
    labels = cleaned["label"].to_numpy(dtype=int)

    split_data = stratified_split_and_standardize(
        features=feature_matrix,
        labels=labels,
        train_ratio=TRAIN_RATIO,
        seed=RANDOM_SEED,
    )

    model = ManualLogisticRegression(
        learning_rate=learning_rate,
        max_epochs=max_epochs,
        tolerance=tolerance,
        l2_lambda=l2_lambda,
        threshold=DECISION_THRESHOLD,
    )
    model.fit(split_data.x_train, split_data.y_train)

    test_predictions = model.predict(split_data.x_test)
    evaluation_core = evaluate_predictions(split_data.y_test, test_predictions)
    trained_at = datetime.now(timezone.utc).isoformat()

    parameter_rows = []
    for idx, (symbol, key, name) in enumerate(FEATURE_METADATA):
        weight_val = float(model.weights[idx])
        direction = (
            "phishing"
            if weight_val > 1e-6
            else ("legitimate" if weight_val < -1e-6 else "neutral")
        )
        parameter_rows.append(
            {
                "symbol": symbol,
                "key": key,
                "name": name,
                "weight": round(weight_val, 6),
                "mean": round(float(split_data.mean[idx]), 6),
                "stdDev": round(float(split_data.std_dev[idx]), 6),
                "direction": direction,
            }
        )

    artifact_payload = {
        "model": {
            "weights": [float(w) for w in model.weights],
            "bias": float(model.bias),
            "threshold": DECISION_THRESHOLD,
        },
        "scaler": {
            "mean": [float(m) for m in split_data.mean],
            "stdDev": [float(s) for s in split_data.std_dev],
        },
        "evaluation": {
            "datasetName": dataset_path.name,
            "totalCleanedRecords": int(len(cleaned)),
            "trainRecords": int(len(split_data.y_train)),
            "testRecords": int(len(split_data.y_test)),
            "threshold": DECISION_THRESHOLD,
            "confusionMatrix": evaluation_core["confusionMatrix"],
            "metrics": evaluation_core["metrics"],
            "trainedAt": trained_at,
        },
        "parametersSummary": {
            "bias": round(float(model.bias), 6),
            "learningRate": learning_rate,
            "maxEpochs": max_epochs,
            "epochsCompleted": model.epochs_completed,
            "tolerance": tolerance,
            "trainSize": int(len(split_data.y_train)),
            "testSize": int(len(split_data.y_test)),
            "featureCount": len(FEATURE_METADATA),
            "parameters": parameter_rows,
            "costHistory": _downsample_cost_history(model.cost_history),
        },
    }

    ARTIFACTS_DIR.mkdir(parents=True, exist_ok=True)
    with artifacts_path.open("w", encoding="utf-8") as fh:
        json.dump(artifact_payload, fh, indent=2)

    return artifact_payload
