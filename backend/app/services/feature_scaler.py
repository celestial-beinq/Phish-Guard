"""Z-score feature standardization using saved training mean μ and std σ (Equation 3.16)."""

import numpy as np


def standardize_vector(feature_vector: np.ndarray, mean: np.ndarray, std_dev: np.ndarray) -> np.ndarray:
    """Standardize a raw feature vector using saved training statistics."""
    safe_std = np.where(std_dev == 0, 1.0, std_dev)
    return (feature_vector - mean) / safe_std
