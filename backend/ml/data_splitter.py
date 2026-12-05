"""Stratified 80/20 splitting and z-score standardization implementing Algorithm 3.3."""

from dataclasses import dataclass
import numpy as np


@dataclass(frozen=True)
class SplitAndScaledData:
    x_train: np.ndarray
    y_train: np.ndarray
    x_test: np.ndarray
    y_test: np.ndarray
    mean: np.ndarray
    std_dev: np.ndarray


def stratified_split_and_standardize(
    features: np.ndarray,
    labels: np.ndarray,
    train_ratio: float = 0.8,
    seed: int = 42,
) -> SplitAndScaledData:
    """
    Implement Algorithm 3.3:
    - Shuffle indices separately within each class c in {0, 1} using a fixed seed.
    - Assign floor(r * m_c) records of each class to training and the remainder to test.
    - Compute feature-wise mean μ_j and std σ_j strictly from X_train (Eq. 3.14-3.15).
    - Guard σ_j == 0 by setting σ_j = 1.0 before applying z-score scaling (Eq. 3.16).
    """
    rng = np.random.default_rng(seed)
    train_indices: list[int] = []
    test_indices: list[int] = []

    for cls in (0, 1):
        cls_indices = np.where(labels == cls)[0]
        rng.shuffle(cls_indices)
        split_at = int(np.floor(train_ratio * len(cls_indices)))
        train_indices.extend(cls_indices[:split_at].tolist())
        test_indices.extend(cls_indices[split_at:].tolist())

    rng.shuffle(train_indices)
    rng.shuffle(test_indices)

    x_train_raw = features[train_indices]
    y_train = labels[train_indices]
    x_test_raw = features[test_indices]
    y_test = labels[test_indices]

    mean = np.mean(x_train_raw, axis=0)
    std_dev = np.std(x_train_raw, axis=0)
    safe_std = np.where(std_dev == 0.0, 1.0, std_dev)

    x_train = (x_train_raw - mean) / safe_std
    x_test = (x_test_raw - mean) / safe_std

    return SplitAndScaledData(
        x_train=x_train,
        y_train=y_train,
        x_test=x_test,
        y_test=y_test,
        mean=mean,
        std_dev=safe_std,
    )
