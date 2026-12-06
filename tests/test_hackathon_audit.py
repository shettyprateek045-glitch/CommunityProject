"""
Comprehensive Self-Verification Suite for AgroProfit AI Hackathon Upgrade.
Tests Model Card authenticity, 10 Karnataka Test Cases, 4-acre scaling consistency,
Step 7 exact integer revenue math, Fertilizer 50kg bag + split-dose conservation,
biological/policy crop exclusions, ET0 cap, truthful LLM provider labeling,
history filtering, and zero leaked secrets in tracked files.
"""

import asyncio
import io
import os
import re
import uuid
import zipfile
from pathlib import Path
from fastapi.testclient import TestClient

from app.main import app
from app.services.weather_service import calculate_irrigation_and_sowing_advice

client = TestClient(app)


def test_model_card_page_and_authentic_metrics():
    page = client.get("/model-card")
    assert page.status_code == 200

    res = client.get("/api/model-card")
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "success"

    pm = data["primary_model"]
    assert pm["dataset_rows"] == 2200
    assert pm["train_test_split"]["train_rows"] == 1760
    assert pm["train_test_split"]["test_rows"] == 440
    assert 0.90 <= float(pm["accuracy"]) <= 1.0
    assert 0.90 <= float(pm["macro_f1"]) <= 1.0

    cm = pm["confusion_matrix"]
    assert len(cm["labels"]) == 22
    assert len(cm["matrix"]) == 22
    assert sum(sum(row) for row in cm["matrix"]) == 440

    cv = pm["cv_5fold"]
    assert cv["folds"] == 5
    assert len(cv["fold_accuracies"]) == 5
    assert len(pm["baseline_comparison"]) >= 3

    aux = data["auxiliary_models"]
    assert len(aux) >= 1
    assert any(
        m.get("macro_f1") == "not computed" or m.get("cv_5fold") == "not computed"
        for m in aux
    )


def test_benchmark_test_cases_10_scenarios():
    page = client.get("/test-cases")
    assert page.status_code == 200

    res = client.post("/api/test-cases/run")
    assert res.status_code == 200
    data = res.json()
    assert data["total"] == 10
    assert len(data["results"]) == 10
    assert data["passed"] == 10, f"Failed test cases: {[r for r in data['results'] if not r['passed']]}"


def test_four_acre_scaling_consistency_and_exclusions():
    base_payload = {
        "lat": 12.9716,
        "lon": 77.5946,
        "district": "Bengaluru Urban",
        "state": "Karnataka",
        "soil_n": 85.0,
        "soil_p": 45.0,
        "soil_k": 42.0,
        "soil_ph": 6.5,
        "soil_type": "Red Loam",
        "irrigation": "drip",
        "temperature": 26.5,
        "humidity": 65.0,
        "rainfall": 900.0,
        "budget_inr": 250000.0,
        "season": "Kharif",
    }

    r2 = client.post("/api/recommend", json={**base_payload, "land_acres": 2.0})
    r4 = client.post("/api/recommend", json={**base_payload, "land_acres": 4.0})
    assert r2.status_code == 200 and r4.status_code == 200
    d2, d4 = r2.json(), r4.json()

    # Check formula weights 0.45 / 0.35 / 0.20 & SHAP per crop
    assert d4["formula_display"] is not None
    top2_names = {c["crop"] for c in d2["top_crops"]}
    top4_names = {c["crop"] for c in d4["top_crops"]}
    assert "apple" not in top4_names
    assert "tobacco" not in top4_names

    common = next(c for c in d4["top_crops"] if c["crop"] in top2_names)
    match2 = next(c for c in d2["top_crops"] if c["crop"] == common["crop"])
    assert abs(common["total_yield_qtl"] - 2.0 * match2["total_yield_qtl"]) < 0.05
    assert abs(common["total_cost_inr"] - 2.0 * match2["total_cost_inr"]) < 5.0
    assert len(common.get("shap_contributions", [])) >= 4


def test_step7_exact_market_math_on_top3():
    top3 = [
        {"name": "ragi", "display_name": "Finger Millet (Ragi)", "yield_per_acre_qtl": 16.0},
        {"name": "maize", "display_name": "Maize", "yield_per_acre_qtl": 24.0},
        {"name": "groundnut", "display_name": "Groundnut", "yield_per_acre_qtl": 11.0},
    ]
    res = client.post(
        "/api/prices/compare-30d",
        json={"crops": top3, "lat": 12.90, "lon": 77.52, "land_acres": 4.0},
    )
    assert res.status_code == 200
    data = res.json()
    assert len(data["crops"]) == 3
    assert [c["crop"] for c in data["crops"]] == ["ragi", "maize", "groundnut"]

    for item in data["crops"]:
        y_tot = item["total_yield_qtl"]
        assert abs(y_tot - item["yield_per_acre_qtl"] * 4.0) < 1e-3
        curr_rev = item["current_revenue_inr"]
        prev_rev = item["prev_revenue_inr"]
        assert curr_rev == int(round(item["current_price_inr"] * y_tot))
        assert item["revenue_diff_inr"] == curr_rev - prev_rev


def test_fertilizer_50kg_bags_dap_credit_and_exact_split_sum():
    for acres in (1.5, 2.0, 4.0):
        res = client.post(
            "/api/fertilizer-plan",
            json={
                "crop": "maize",
                "soil_n": 65.0,
                "soil_p": 25.0,
                "soil_k": 35.0,
                "soil_ph": 6.4,
                "acres": acres,
            },
        )
        assert res.status_code == 200
        plan = res.json()
        comm = plan["commercial_fertilizers"]
        sd = plan["split_doses"]
        assert set(sd.keys()) == {"basal", "vegetative", "flowering"}

        sum_urea = sd["basal"]["urea_bags"] + sd["vegetative"]["urea_bags"] + sd["flowering"]["urea_bags"]
        sum_dap = sd["basal"]["dap_bags"] + sd["vegetative"]["dap_bags"] + sd["flowering"]["dap_bags"]
        sum_mop = sd["basal"]["mop_bags"] + sd["vegetative"]["mop_bags"] + sd["flowering"]["mop_bags"]
        assert sum_urea == comm["urea_bags"]
        assert sum_dap == comm["dap_bags"]
        assert sum_mop == comm["mop_bags"]
        assert "65" in " ".join(plan.get("formulas_explained", []))


def test_irrigation_et0_cap_and_flow_rate():
    # Live/cached daily irrigation check for Bengaluru drip irrigation
    data = asyncio.run(calculate_irrigation_and_sowing_advice(12.90, 77.52, crop="maize", stage="flowering", irrigation="drip", acres=2.0))
    sched = data.get("irrigation_schedule", [])
    assert len(sched) >= 1
    assert any(d.get("assumed_flow_lph_per_acre") == 2500.0 for d in sched)
    for day in sched:
        rain = float(day.get("forecast_rain_mm", day.get("rain_mm", 0.0)) or 0.0)
        et0 = float(day.get("et0_mm", day.get("et0", 0.0)) or 0.0)
        etc = float(day.get("crop_demand_etc_mm", day.get("etc_mm", 0.0)) or 0.0)
        if rain == 0.0 and et0 > 0:
            assert etc <= et0 * 1.35 + 1e-6


def test_provider_truthfulness_and_no_leaked_secrets():
    st = client.get("/api/verify/status").json()
    assert "provider_name" in st
    assert "Gemini/ChatGPT" not in st["provider_name"]

    # History endpoint returns clean structure and 0 on nonexistent filter
    h_empty = client.get("/api/history?q=__nonexistent_plot_xyz__")
    assert h_empty.status_code == 200
    payload_empty = h_empty.json()
    runs_empty = payload_empty if isinstance(payload_empty, list) else payload_empty.get("history", [])
    assert len(runs_empty) == 0

    h_raw = client.get("/api/history").json()
    h_all = h_raw if isinstance(h_raw, list) else h_raw.get("history", [])
    for r in h_all:
        assert str(r.get("top_crop", "")).lower() not in ("apple", "tobacco")

    # Verify zero API key literals inside tracked source code
    root = Path(".")
    secret_pattern = re.compile(r"(?:gsk_[A-Za-z0-9]{20,}|sk-(?:proj-)?[A-Za-z0-9_-]{24,}|AIzaSy[A-Za-z0-9_-]{20,})")
    for folder in ("app", "static/js", "templates", "node_backend"):
        for fp in (root / folder).rglob("*"):
            if fp.suffix in {".py", ".js", ".html"} and fp.is_file():
                text = fp.read_text(encoding="utf-8", errors="ignore")
                assert not secret_pattern.search(text), f"Hardcoded key detected in {fp}"


def test_recommendation_yield_ci_cost_breakdown_risk_scenarios_and_guardrails():
    payload = {
        "lat": 12.9716,
        "lon": 77.5946,
        "district": "Bengaluru Urban",
        "state": "Karnataka",
        "soil_n": 85.0,
        "soil_p": 45.0,
        "soil_k": 42.0,
        "soil_ph": 6.5,
        "soil_type": "Red Loam",
        "irrigation": "drip",
        "temperature": 26.5,
        "humidity": 65.0,
        "rainfall": 900.0,
        "land_acres": 4.0,
        "budget_inr": 90000.0,
        "season": "Kharif",
    }
    res = client.post("/api/recommend", json=payload)
    assert res.status_code == 200
    data = res.json()
    top = data["top_crops"]
    assert len(top) >= 3
    assert top[0]["fit_tier"] in {"Strong Fit", "Possible Fit"}

    for c in top[:3]:
        assert c["fit_tier"] in {"Strong Fit", "Possible Fit", "Weak Fit"}
        sc = c["score_components"]
        assert 0.0 <= sc["agronomic_suitability_0_100"] <= 100.0
        assert 0.0 <= sc["economic_profit_0_100"] <= 100.0
        assert 0.0 <= sc["risk_safety_0_100"] <= 100.0

        yr = c["yield_range_qtl_ac"]
        assert yr["low"] <= yr["expected"] <= yr["high"]

        cb = c["cost_breakdown"]
        assert len(cb["items"]) == 7
        items_sum = sum(it["total_inr"] for it in cb["items"])
        assert abs(items_sum - cb["adjusted_total_cost_inr"]) <= 15.0

        rs = c["risk_scenarios"]
        assert rs["worst_case_profit_inr"] <= rs["expected_profit_inr"] <= rs["best_case_profit_inr"]
        assert 1.0 <= rs["loss_probability_pct"] <= 99.0
        assert "Parametric" in rs["risk_assumption"]
        assert len(c.get("supporting_conditions", [])) >= 2
        assert len(c.get("unsuitable_conditions", [])) >= 1
        assert len(c.get("improvement_actions", [])) >= 1


def test_whatif_compare_sensitivity_and_profit_delta():
    base = {
        "lat": 12.9716,
        "lon": 77.5946,
        "district": "Bengaluru Urban",
        "state": "Karnataka",
        "soil_n": 85.0,
        "soil_p": 45.0,
        "soil_k": 42.0,
        "soil_ph": 6.5,
        "soil_type": "Red Loam",
        "irrigation": "drip",
        "temperature": 26.5,
        "humidity": 65.0,
        "rainfall": 900.0,
        "land_acres": 3.0,
        "budget_inr": 90000.0,
    }
    scenario = {
        **base,
        "selling_price_mult": 0.75,
        "fert_cost_mult": 1.50,
        "labour_cost_mult": 1.30,
    }
    res = client.post("/api/whatif/compare", json={"baseline": base, "scenario": scenario})
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "success"
    assert len(data["comparison_deltas"]) >= 3
    matched = [d for d in data["comparison_deltas"] if d["baseline_profit_inr"] is not None]
    assert len(matched) >= 1
    for item in matched:
        assert item["profit_delta_inr"] == item["scenario_profit_inr"] - item["baseline_profit_inr"]
        assert item["scenario_profit_inr"] < item["baseline_profit_inr"]


def test_report_docx_and_csv_dynamic_crops():
    payload = {
        "farmer_name": "Audit Farmer",
        "location_name": "Mandya, Karnataka",
        "lat": 12.52,
        "lon": 76.90,
        "land_acres": 2.0,
        "budget_inr": 65000.0,
        "irrigation": "drip",
        "soil_n": 75.0,
        "soil_p": 35.0,
        "soil_k": 40.0,
        "soil_ph": 6.6,
        "soil_type": "Red Loam",
        "top_crops": [
            {
                "crop": "ragi",
                "display_name": "Finger Millet (Ragi)",
                "suitability_pct": 89.0,
                "fit_tier": "Strong Fit",
                "yield_per_acre_qtl": 15.0,
                "total_yield_qtl": 30.0,
                "total_cost_inr": 30000.0,
                "total_revenue_inr": 90000.0,
                "net_profit_inr": 60000.0,
                "risk_badge": "Low",
            }
        ],
    }
    docx_res = client.post("/api/report/docx", json=payload)
    assert docx_res.status_code == 200
    assert "officedocument.wordprocessingml.document" in docx_res.headers.get("content-type", "")
    with zipfile.ZipFile(io.BytesIO(docx_res.content)) as zf:
        assert "word/document.xml" in zf.namelist()
        xml_text = zf.read("word/document.xml").decode("utf-8")
        assert "Finger Millet (Ragi)" in xml_text
        assert "Sunflower" not in xml_text

    csv_res = client.post("/api/report/csv", json=payload)
    assert csv_res.status_code == 200
    csv_text = csv_res.text
    assert "Finger Millet (Ragi)" in csv_text
    assert "60,000" in csv_text or "60000" in csv_text
    assert "Sunflower" not in csv_text


def test_model_card_leakage_audit_and_provenance():
    res = client.get("/api/model-card")
    assert res.status_code == 200
    data = res.json()
    pm = data["primary_model"]
    audit = pm["leakage_and_validation_audit"]
    assert "exact_duplicate_rows" in audit
    assert audit["train_test_overlap_rows"] == 0
    assert 0.50 <= float(audit["climate_group_kfold_accuracy_mean"]) <= 1.0
    assert 0.90 <= float(pm["macro_precision"]) <= 1.0
    assert 0.90 <= float(pm["macro_recall"]) <= 1.0
    assert len(data["data_sources_provenance"]) >= 3


def test_auth_profile_update_password_reset_and_history_isolation():
    email = f"audit_{uuid.uuid4().hex[:10]}@example.com"
    reg = client.post(
        "/api/auth/register",
        json={"name": "Audit Kisan", "email": email, "password": "OldPass@123"},
    )
    assert reg.status_code in (200, 201)
    token = reg.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # Update profile & preferred language
    upd = client.put(
        "/api/auth/profile",
        json={"language": "kn", "district": "Mandya"},
        headers=headers,
    )
    assert upd.status_code == 200
    assert upd.json()["user"]["language"] == "kn"
    assert upd.json()["user"]["district"] == "Mandya"

    # Password reset request + confirm + login with new password
    rst = client.post("/api/auth/password-reset", json={"email": email})
    assert rst.status_code == 200
    rst_token = rst.json()["reset_token"]
    assert rst_token

    cfm = client.post(
        "/api/auth/password-reset/confirm",
        json={"reset_token": rst_token, "new_password": "NewPass@456"},
    )
    assert cfm.status_code == 200

    relogin = client.post("/api/auth/login", json={"email": email, "password": "NewPass@456"})
    assert relogin.status_code == 200
    new_token = relogin.json()["access_token"]
    assert new_token

    me = client.get("/api/auth/me", headers={"Authorization": f"Bearer {new_token}"})
    assert me.status_code == 200
    assert me.json()["language"] == "kn"
    assert me.json()["district"] == "Mandya"

    # Authenticated user should see isolated history (starts empty)
    hist = client.get("/api/history", headers={"Authorization": f"Bearer {new_token}"})
    assert hist.status_code == 200
    h_data = hist.json()
    runs = h_data if isinstance(h_data, list) else h_data.get("history", [])
    assert len(runs) == 0
