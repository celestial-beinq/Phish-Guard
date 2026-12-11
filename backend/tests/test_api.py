"""API integration tests for Tier 2 Flask REST endpoints."""

import json
from pathlib import Path

import pytest

from app import create_app
from app.routes import predict_routes
from app.services.site_checker import SiteCheckResult


@pytest.fixture(autouse=True)
def _offline_network(monkeypatch):
    """Keep API tests offline: fake DNS/geo and a reachable site by default."""
    monkeypatch.setattr(
        predict_routes,
        "resolve_host",
        lambda host: {"host": host, "ip": "93.184.216.34", "resolved": True, "geo": None},
    )
    monkeypatch.setattr(
        predict_routes,
        "check_site",
        lambda url, network=None: SiteCheckResult(True, "reachable", "ok", 200),
    )


def _write_sample_artifacts(path: Path) -> None:
    payload = {
        "model": {
            "weights": [0.4, 0.3, 0.25, 0.35, 0.6, -0.3, 0.7, 0.45, 0.2],
            "bias": -0.2,
            "threshold": 0.5,
        },
        "scaler": {
            "mean": [35.0, 2.0, 0.5, 1.0, 0.05, 0.7, 0.5, 0.02, 1.0],
            "stdDev": [20.0, 1.2, 0.8, 1.0, 0.22, 0.46, 0.9, 0.14, 1.5],
        },
        "evaluation": {
            "datasetName": "test_sample.csv",
            "totalCleanedRecords": 100,
            "trainRecords": 80,
            "testRecords": 20,
            "threshold": 0.5,
            "confusionMatrix": {"tp": 9, "fp": 1, "fn": 1, "tn": 9, "total": 20},
            "metrics": {
                "accuracy": 0.9,
                "precision": 0.9,
                "recall": 0.9,
                "f1Score": 0.9,
                "specificity": 0.9,
                "falsePositiveRate": 0.1,
                "falseNegativeRate": 0.1,
            },
            "trainedAt": "2026-01-01T00:00:00Z",
        },
        "parametersSummary": {
            "bias": -0.2,
            "learningRate": 0.1,
            "maxEpochs": 500,
            "epochsCompleted": 200,
            "tolerance": 1e-7,
            "trainSize": 80,
            "testSize": 20,
            "featureCount": 9,
            "parameters": [],
            "costHistory": [{"epoch": 1, "cost": 0.69}, {"epoch": 200, "cost": 0.21}],
        },
    }
    path.write_text(json.dumps(payload), encoding="utf-8")


def test_predict_and_validation(tmp_path: Path):
    artifact_file = tmp_path / "model_artifacts.json"
    _write_sample_artifacts(artifact_file)
    app = create_app(artifacts_path=artifact_file)
    client = app.test_client()

    health_res = client.get("/api/health")
    assert health_res.status_code == 200
    assert health_res.get_json()["modelLoaded"] is True

    bad_res = client.post("/api/predict", json={"url": "   "})
    assert bad_res.status_code == 400

    ok_res = client.post(
        "/api/predict",
        json={"url": "http://secure-login.paypal.com.example.net/verify?id=1"},
    )
    assert ok_res.status_code == 200
    body = ok_res.get_json()
    assert body["outcome"] == "classified"
    assert body["predictedClass"] in ("Phishing", "Legitimate")
    assert len(body["features"]) == 9
    assert body["siteCheck"]["exists"] is True


def test_predict_stops_when_site_does_not_exist(tmp_path: Path, monkeypatch):
    artifact_file = tmp_path / "model_artifacts.json"
    _write_sample_artifacts(artifact_file)
    app = create_app(artifacts_path=artifact_file)
    client = app.test_client()

    monkeypatch.setattr(
        predict_routes,
        "check_site",
        lambda url, network=None: SiteCheckResult(
            False, "dns_failed", "The domain 'nope.invalid' does not exist."
        ),
    )

    res = client.post("/api/predict", json={"url": "http://nope.invalid/login"})
    assert res.status_code == 200
    body = res.get_json()
    assert body["outcome"] == "not_found"
    assert body["siteCheck"]["reason"] == "dns_failed"
    assert "predictedClass" not in body
    assert "features" not in body


@pytest.fixture
def client(tmp_path: Path):
    artifact_file = tmp_path / "model_artifacts.json"
    _write_sample_artifacts(artifact_file)
    return create_app(artifacts_path=artifact_file).test_client()


def test_predict_trusts_well_known_domain_with_long_path(client):
    url = "https://docs.github.com/en/get-started/getting-started-with-git/ignoring-files"
    response = client.post("/api/predict", json={"url": url})
    assert response.status_code == 200
    body = response.get_json()
    assert body["predictedClass"] == "Legitimate"
    assert body["predictedLabel"] == 0
    assert body["verdictSource"] == "trusted_domain"
    assert body["trustedDomain"]["domain"] == "github.com"
    assert body["modelPredictedClass"] in {"Phishing", "Legitimate"}


def test_predict_does_not_trust_lookalike_domain(client):
    url = "http://paypal.com.secure-verify-login.example/update"
    body = client.post("/api/predict", json={"url": url}).get_json()
    assert body["verdictSource"] == "model"
    assert body["trustedDomain"] is None
    assert body["predictedClass"] == body["modelPredictedClass"]


def test_classify_runs_model_without_network(tmp_path: Path, monkeypatch):
    artifact_file = tmp_path / "model_artifacts.json"
    _write_sample_artifacts(artifact_file)
    client = create_app(artifacts_path=artifact_file).test_client()

    def _no_network(*_args, **_kwargs):
        raise AssertionError("/api/classify must not touch the network")

    monkeypatch.setattr(predict_routes, "resolve_host", _no_network)
    monkeypatch.setattr(predict_routes, "check_site", _no_network)

    res = client.post("/api/classify", json={"url": "http://made-up-bank-login.example/verify"})
    assert res.status_code == 200
    body = res.get_json()
    assert body["outcome"] == "classified"
    assert body["predictedClass"] in ("Phishing", "Legitimate")
    assert 0.0 <= body["probability"] <= 1.0
    assert len(body["features"]) == 9
    assert "siteCheck" not in body


def test_classify_rejects_bad_input(tmp_path: Path):
    artifact_file = tmp_path / "model_artifacts.json"
    _write_sample_artifacts(artifact_file)
    client = create_app(artifacts_path=artifact_file).test_client()

    assert client.post("/api/classify", json={}).status_code == 400
    assert client.post("/api/classify", json={"url": "   "}).status_code == 400
