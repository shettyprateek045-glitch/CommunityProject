"""
Exports authentic static JSON bundles under static/data/ for static CDN hosts
(Zoho Catalyst Slate / Netlify / GitHub Pages) so /model-card, /test-cases,
Step 6 multi-objective recommendations, and What-If scenarios operate with exact
backend dataset & metric parity even when Python FastAPI is not co-hosted.
"""

import csv
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from app.services.model_card_service import get_full_model_card  # noqa: E402
from app.services.test_cases_service import BENCHMARK_SCENARIOS, run_benchmark_test_cases  # noqa: E402


def _load_crop_climate_centroids() -> dict:
    centroids = {}
    sums = {}
    counts = {}
    csv_path = ROOT / "Crop_recommendation.csv"
    if not csv_path.exists():
        return centroids
    with csv_path.open("r", encoding="utf-8") as fh:
        for row in csv.DictReader(fh):
            label = str(row.get("label") or "").strip().lower()
            if not label:
                continue
            counts[label] = counts.get(label, 0) + 1
            bucket = sums.setdefault(label, {"temp": 0.0, "hum": 0.0, "rain": 0.0})
            bucket["temp"] += float(row.get("temperature") or 26.0)
            bucket["hum"] += float(row.get("humidity") or 65.0)
            bucket["rain"] += float(row.get("rainfall") or 750.0)
    for label, bucket in sums.items():
        n = max(1, counts[label])
        centroids[label] = {
            "ideal_temp_c": round(bucket["temp"] / n, 1),
            "ideal_humidity_pct": round(bucket["hum"] / n, 1),
            "ideal_rainfall_mm": round(bucket["rain"] / n, 1),
        }
    return centroids


def export_all() -> None:
    out_dir = ROOT / "static" / "data"
    out_dir.mkdir(parents=True, exist_ok=True)

    # 1. Authentic Model Card JSON
    mc = get_full_model_card(force_recompute=True)
    (out_dir / "model_card.json").write_text(
        json.dumps(mc, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )

    # 2. Authentic 10-Scenario Benchmark Results
    tc_payload = {
        "status": "success",
        "scenarios": BENCHMARK_SCENARIOS,
        "run_result": run_benchmark_test_cases(),
    }
    (out_dir / "test_cases.json").write_text(
        json.dumps(tc_payload, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )

    # 3. Full Agronomy + APMC Price + Schemes + Rotation Catalog
    prices_map = {}
    with (ROOT / "data" / "prices.csv").open("r", encoding="utf-8") as fh:
        for r in csv.DictReader(fh):
            key = str(r.get("crop") or "").strip().lower()
            prices_map[key] = {
                "commodity_name": r.get("commodity_name") or key,
                "modal_price": float(r.get("modal_price") or 2400),
                "min_price": float(r.get("min_price") or 2000),
                "max_price": float(r.get("max_price") or 2800),
                "volatility_std": float(r.get("price_volatility_std") or 180),
                "trend_12m": [float(r.get(f"trend_m{i}") or r.get("modal_price") or 2400) for i in range(1, 13)],
            }

    centroids = _load_crop_climate_centroids()
    crops = []
    with (ROOT / "data" / "crop_economics.csv").open("r", encoding="utf-8") as fh:
        for r in csv.DictReader(fh):
            key = str(r.get("crop") or "").strip().lower()
            p_info = prices_map.get(key, {
                "commodity_name": r.get("display_name") or key,
                "modal_price": 3200.0,
                "min_price": 2800.0,
                "max_price": 3600.0,
                "volatility_std": 250.0,
                "trend_12m": [3200.0] * 12,
            })
            c_info = centroids.get(key, {
                "ideal_temp_c": 26.0,
                "ideal_humidity_pct": 65.0,
                "ideal_rainfall_mm": float(r.get("water_need_mm") or 650),
            })
            crops.append({
                "crop": key,
                "display_name": r.get("display_name") or key.title(),
                "kannada_name": r.get("kannada_name") or r.get("display_name") or key,
                "yield_per_acre_qtl": float(r.get("yield_per_acre_qtl") or 12.0),
                "cost_per_acre_inr": float(r.get("cost_per_acre_inr") or 18000.0),
                "water_need_level": r.get("water_need_level") or "Medium",
                "water_need_mm": float(r.get("water_need_mm") or 600.0),
                "season": r.get("season") or "Kharif",
                "duration_days": int(float(r.get("duration_days") or 110)),
                "rotation_category": r.get("rotation_category") or "Cereal",
                "preferred_soil": r.get("preferred_soil") or "Loamy",
                "ideal_n": float(r.get("ideal_n") or 60.0),
                "ideal_p": float(r.get("ideal_p") or 40.0),
                "ideal_k": float(r.get("ideal_k") or 40.0),
                "ideal_ph": float(r.get("ideal_ph") or 6.5),
                **c_info,
                **p_info,
            })

    schemes = json.loads((ROOT / "data" / "schemes.json").read_text(encoding="utf-8"))
    rotation_rules = json.loads((ROOT / "data" / "rotation_rules.json").read_text(encoding="utf-8"))

    catalog = {
        "status": "success",
        "crops": crops,
        "schemes": schemes,
        "rotation_rules": rotation_rules,
    }
    (out_dir / "agronomy_catalog.json").write_text(
        json.dumps(catalog, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )
    print(f"Exported static parity bundles: model_card.json, test_cases.json ({tc_payload['run_result']['passed']}/{tc_payload['run_result']['total']}), agronomy_catalog.json ({len(crops)} crops)")


if __name__ == "__main__":
    export_all()
