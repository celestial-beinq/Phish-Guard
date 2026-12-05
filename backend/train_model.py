"""CLI runner to train and evaluate the manual logistic regression model."""

import argparse
from pathlib import Path
from app.config import (
    DEFAULT_DATASET_PATH,
    DEFAULT_L2_LAMBDA,
    DEFAULT_LEARNING_RATE,
    DEFAULT_MAX_EPOCHS,
    DEFAULT_TOLERANCE,
    MODEL_ARTIFACTS_PATH,
)
from ml.pipeline import run_training_pipeline


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Train PhishGuard logistic regression model with manual gradient descent."
    )
    parser.add_argument("--dataset", type=Path, default=DEFAULT_DATASET_PATH)
    parser.add_argument("--output", type=Path, default=MODEL_ARTIFACTS_PATH)
    parser.add_argument("--lr", type=float, default=DEFAULT_LEARNING_RATE)
    parser.add_argument("--epochs", type=int, default=DEFAULT_MAX_EPOCHS)
    parser.add_argument("--tol", type=float, default=DEFAULT_TOLERANCE)
    parser.add_argument("--l2", type=float, default=DEFAULT_L2_LAMBDA)
    parser.add_argument(
        "--no-reverse-labels",
        action="store_true",
        help="Skip label flip (1 - y) if dataset already encodes phishing as 1.",
    )
    args = parser.parse_args()

    result = run_training_pipeline(
        dataset_path=args.dataset,
        artifacts_path=args.output,
        learning_rate=args.lr,
        max_epochs=args.epochs,
        tolerance=args.tol,
        l2_lambda=args.l2,
        reverse_phiusiil_labels=not args.no_reverse_labels,
    )

    metrics = result["evaluation"]["metrics"]
    cm = result["evaluation"]["confusionMatrix"]
    print(f"Training completed in {result['parametersSummary']['epochsCompleted']} epochs.")
    print(f"Saved model artifacts to: {args.output}")
    print(
        f"Accuracy={metrics['accuracy']:.4f}, Precision={metrics['precision']:.4f}, "
        f"Recall={metrics['recall']:.4f}, F1={metrics['f1Score']:.4f}"
    )
    print(f"Confusion Matrix: TP={cm['tp']}, FP={cm['fp']}, FN={cm['fn']}, TN={cm['tn']}")


if __name__ == "__main__":
    main()
