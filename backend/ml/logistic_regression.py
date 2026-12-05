"""Manual Logistic Regression trained by Batch Gradient Descent in NumPy (Algorithm 3.4)."""

from dataclasses import dataclass
import numpy as np


def sigmoid_array(z: np.ndarray) -> np.ndarray:
    """Numerically stable vectorized sigmoid σ(z) = 1 / (1 + e^-z) (Equation 2.7 / 3.17)."""
    clipped = np.clip(z, -500.0, 500.0)
    return 1.0 / (1.0 + np.exp(-clipped))


@dataclass
class TrainingHistoryPoint:
    epoch: int
    cost: float


class ManualLogisticRegression:
    """
    Binary logistic regression optimized via hand-implemented batch gradient descent.
    No scikit-learn or external ML training routines are used (Section 1.4 & 2.5).
    """

    def __init__(
        self,
        learning_rate: float = 0.1,
        max_epochs: int = 2000,
        tolerance: float = 1e-7,
        l2_lambda: float = 0.0,
        threshold: float = 0.5,
    ) -> None:
        self.learning_rate = learning_rate
        self.max_epochs = max_epochs
        self.tolerance = tolerance
        self.l2_lambda = l2_lambda
        self.threshold = threshold
        self.weights: np.ndarray | None = None
        self.bias: float = 0.0
        self.cost_history: list[TrainingHistoryPoint] = []
        self.epochs_completed: int = 0

    def compute_cost(self, y_true: np.ndarray, y_hat: np.ndarray) -> float:
        """
        Binary cross-entropy cost J(w, b) with optional L2 penalty (Equations 3.18 & 2.20).
        Predicted probabilities are clipped away from 0 and 1 to avoid log(0).
        """
        m = y_true.shape[0]
        eps = 1e-12
        probs = np.clip(y_hat, eps, 1.0 - eps)
        bce = -np.mean(y_true * np.log(probs) + (1.0 - y_true) * np.log(1.0 - probs))
        if self.l2_lambda > 0.0 and self.weights is not None:
            bce += (self.l2_lambda / (2.0 * m)) * float(np.sum(self.weights ** 2))
        return float(bce)

    def fit(self, x_train: np.ndarray, y_train: np.ndarray) -> "ManualLogisticRegression":
        """Train weights w and bias b with batch gradient descent (Algorithm 3.4)."""
        m, n_features = x_train.shape
        self.weights = np.zeros(n_features, dtype=np.float64)
        self.bias = 0.0
        self.cost_history = []

        y_vec = y_train.astype(np.float64)
        prev_cost: float | None = None

        for epoch in range(1, self.max_epochs + 1):
            z = x_train @ self.weights + self.bias
            y_hat = sigmoid_array(z)
            cost = self.compute_cost(y_vec, y_hat)
            self.cost_history.append(TrainingHistoryPoint(epoch=epoch, cost=cost))

            error = y_hat - y_vec
            dw = (x_train.T @ error) / m
            if self.l2_lambda > 0.0:
                dw += (self.l2_lambda / m) * self.weights
            db = float(np.mean(error))

            self.weights -= self.learning_rate * dw
            self.bias -= self.learning_rate * db
            self.epochs_completed = epoch

            if prev_cost is not None and abs(cost - prev_cost) < self.tolerance:
                break
            prev_cost = cost

        return self

    def predict_proba(self, x: np.ndarray) -> np.ndarray:
        if self.weights is None:
            raise RuntimeError("Model has not been fitted yet.")
        return sigmoid_array(x @ self.weights + self.bias)

    def predict(self, x: np.ndarray) -> np.ndarray:
        return (self.predict_proba(x) >= self.threshold).astype(int)
