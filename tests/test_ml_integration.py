"""
Integration tests for connected ML models (price_2, irri_1, irri_2, soil1 CNN),
model readiness endpoint (/api/models/status), and SHC text/scan extraction.
"""

import numpy as np
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def test_models_status_all_loaded():
    resp = client.get("/api/models/status")
    assert resp.status_code == 200
    data = resp.json()
    assert data["status"] == "ready"
    models = data["models"]
    assert models["crop_random_forest"]["loaded"] is True
    assert models["soil_mobilenetv2"]["loaded"] is True
    assert models["soil1_hyperspectral_cnn"]["loaded"] is True
    assert models["price_2_forecaster"]["loaded"] is True
    assert models["irri_1_assessor"]["loaded"] is True
    assert models["irri_2_decider"]["loaded"] is True


def test_soil1_hyperspectral_cnn_predict():
    cube = np.random.default_rng(42).uniform(0.1, 0.8, size=(150, 4, 4)).tolist()
    resp = client.post("/api/soil1/predict", json={"cube": cube})
    assert resp.status_code == 200
    data = resp.json()
    for key in ("p", "k", "mg", "ph"):
        assert key in data
        assert isinstance(data[key], (int, float))


def test_price2_and_irri_ml_connected_in_endpoints():
    tr = client.get("/api/prices/mandi-trends?crop=maize&lat=12.9029&lon=77.5198")
    assert tr.status_code == 200
    tr_data = tr.json()
    assert "ml_price_forecast_inr" in tr_data
    assert tr_data["ml_price_forecast_inr"] > 0

    cmp_resp = client.post(
        "/api/prices/compare-30d",
        json={"lat": 12.9029, "lon": 77.5198, "land_acres": 3.0},
    )
    assert cmp_resp.status_code == 200
    cmp_data = cmp_resp.json()
    assert len(cmp_data["crops"]) >= 1
    assert "ml_price_forecast_inr" in cmp_data["crops"][0]

    irri_resp = client.post(
        "/api/weather/irrigation-schedule",
        json={"lat": 12.9029, "lon": 77.5198, "crop": "maize", "irrigation": "drip", "acres": 2.0},
    )
    assert irri_resp.status_code == 200
    irri_data = irri_resp.json()
    assert irri_data.get("ml_irrigation_assessment") is not None
    assert irri_data["ml_irrigation_assessment"]["need_level"] in ("Low", "Medium", "High")
    assert isinstance(irri_data["ml_irrigation_assessment"]["irrigate_recommended"], bool)


def test_shc_text_scan_extraction():
    sample_shc = (
        "Karnataka Soil Health Card\n"
        "Soil Type: Red Loam\n"
        "Nitrogen: 112 kg/ha\n"
        "Phosphorus: 44 kg/ha\n"
        "Potassium: 52 kg/ha\n"
        "pH: 6.4\n"
        "Organic Carbon: 0.72%\n"
    ).encode("utf-8")
    resp = client.post(
        "/api/soil/shc-scan",
        files={"file": ("card.txt", sample_shc, "text/plain")},
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["success"] is True
    assert data["soil_n"] == 112.0
    assert data["soil_p"] == 44.0
    assert data["soil_k"] == 52.0
    assert data["soil_ph"] == 6.4
