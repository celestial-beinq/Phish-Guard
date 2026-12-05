"""Unit tests for manual NumPy batch gradient descent logistic regression."""

import numpy as np
from ml.logistic_regression import ManualLogisticRegression


def test_gradient_descent_reduces_cost_and_converges():
    rng = np.random.default_rng(7)
    x_legit = rng.normal(loc=-1.5, scale=0.6, size=(80, 9))
    x_phish = rng.normal(loc=1.5, scale=0.6, size=(80, 9))
    x_train = np.vstack([x_legit, x_phish])
    y_train = np.array([0] * 80 + [1] * 80, dtype=int)

    model = ManualLogisticRegression(learning_rate=0.2, max_epochs=500, tolerance=1e-8)
    model.fit(x_train, y_train)

    assert len(model.cost_history) > 1
    assert model.cost_history[-1].cost < model.cost_history[0].cost
    accuracy = float(np.mean(model.predict(x_train) == y_train))
    assert accuracy >= 0.95
