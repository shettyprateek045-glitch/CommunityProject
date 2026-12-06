"""
Decision Engine: Combines Scikit-Learn RandomForest Probabilities with Agronomic Economics
Calculates suitability %, financial projections, budget constraints, multi-factor risk,
NPK fertilizer balancing advice, growth calendars, weather-fit crops, and conditional alternatives.
"""

import math
import os
from datetime import datetime
import pandas as pd
import numpy as np
from typing import Dict, Any, List, Optional
from app.models.loaders import get_crop_rf_model
from app.services.rotation_service import evaluate_crop_rotation


def _normal_cdf(z: float) -> float:
    return 0.5 * math.erfc(-z / math.sqrt(2.0))


def _compute_cultivation_cost_breakdown(
    base_cost_per_acre: float,
    land_acres: float,
    fert_cost_mult: float = 1.0,
    labour_cost_mult: float = 1.0,
    irrigation_cost_mult: float = 1.0,
    transport_cost_mult: float = 1.0,
) -> Dict[str, Any]:
    """Splits crop cultivation cost into itemized ICAR cost heads with user sensitivity multipliers."""
    items_spec = [
        ("land_prep_tillage", "Land Preparation & Tillage", 0.14, 1.0),
        ("seeds", "Certified Seeds / Planting Material", 0.16, 1.0),
        ("fertilizers_manure", "Fertilizers, Soil Amendments & FYM", 0.24, float(fert_cost_mult)),
        ("crop_protection", "Crop Protection & IPM Sprays", 0.13, 1.0),
        ("irrigation_electricity", "Irrigation Water & Pump Energy", 0.11, float(irrigation_cost_mult)),
        ("labour_harvesting", "Field Labour & Harvesting", 0.16, float(labour_cost_mult)),
        ("transport_marketing", "Transport, Loading & Mandi Commission", 0.06, float(transport_cost_mult)),
    ]
    breakdown = []
    total_per_acre = 0.0
    for key, label, share, mult in items_spec:
        per_ac = round(base_cost_per_acre * share * max(0.25, mult), 0)
        tot = round(per_ac * land_acres, 0)
        total_per_acre += per_ac
        breakdown.append({
            "key": key,
            "item": label,
            "per_acre_inr": int(per_ac),
            "total_inr": int(tot),
            "multiplier": round(float(mult), 2),
        })
    return {
        "items": breakdown,
        "adjusted_cost_per_acre_inr": round(total_per_acre, 0),
        "adjusted_total_cost_inr": round(total_per_acre * land_acres, 0),
        "source": "ICAR & Karnataka Directorate of Economics & Statistics Benchmark (2025-26)",
    }

CROP_YOLO_NAME_MAP = {
    "rice": "rice",
    "maize": "maize",
    "chickpea": "gram",
    "kidneybeans": "vigna-radiati(Mung)",
    "pigeonpeas": "gram",
    "mothbeans": "gram",
    "mungbean": "vigna-radiati(Mung)",
    "blackgram": "vigna-radiati(Mung)",
    "lentil": "gram",
    "pomegranate": "Cherry",
    "banana": "banana",
    "mango": "Lemon",
    "grapes": "Cherry",
    "watermelon": "Cucumber",
    "muskmelon": "Cucumber",
    "apple": "Cherry",
    "orange": "Lemon",
    "papaya": "papaya",
    "coconut": "coconut",
    "cotton": "cotton",
    "jute": "jute",
    "coffee": "Coffee-plant",
    "wheat": "wheat",
    "sugarcane": "sugarcane",
    "sunflower": "sunflower",
    "soyabean": "soyabean",
    "tomato": "tomato",
    "chilli": "chilli"
}

_CACHED_ECO_DF = None
_CACHED_PRICE_DF = None

def load_economics_and_prices():
    """Loads crop economics and prices datasets with in-memory caching for zero-latency retrieval."""
    global _CACHED_ECO_DF, _CACHED_PRICE_DF
    if _CACHED_ECO_DF is None or _CACHED_PRICE_DF is None:
        _CACHED_ECO_DF = pd.read_csv("data/crop_economics.csv")
        _CACHED_PRICE_DF = pd.read_csv("data/prices.csv")
    return _CACHED_ECO_DF.copy(), _CACHED_PRICE_DF.copy()

_FEAT_LABELS = {
    "N": "Nitrogen (N)",
    "P": "Phosphorus (P)",
    "K": "Potassium (K)",
    "temperature": "Temperature",
    "humidity": "Humidity",
    "ph": "Soil pH",
    "rainfall": "Rainfall",
}


def compute_rf_tree_contributions(
    rf_model: Any,
    input_row: pd.DataFrame,
    classes: List[str],
    crop_id: str,
) -> Optional[List[Dict[str, Any]]]:
    """
    Computes exact tree-path probability contributions (Tree SHAP / Sabbas decomposition)
    for crop_id across all decision trees in the RandomForest.
    """
    if rf_model is None or not hasattr(rf_model, "estimators_"):
        return None
    norm_classes = [str(c).lower().strip() for c in classes]
    if crop_id not in norm_classes:
        return None
    cls_idx = norm_classes.index(crop_id)
    feat_names = list(input_row.columns)
    x_arr = input_row.to_numpy(dtype=np.float32)
    totals = np.zeros(len(feat_names), dtype=np.float64)

    for est in rf_model.estimators_:
        tree = est.tree_
        node_indicator = tree.decision_path(x_arr)
        nodes = node_indicator.indices[node_indicator.indptr[0]:node_indicator.indptr[1]]
        vals = tree.value  # (n_nodes, 1, n_classes)
        for pos in range(len(nodes) - 1):
            parent = int(nodes[pos])
            child = int(nodes[pos + 1])
            feat_idx = int(tree.feature[parent])
            if feat_idx < 0:
                continue
            p_sum = float(np.sum(vals[parent][0])) or 1.0
            c_sum = float(np.sum(vals[child][0])) or 1.0
            p_prob = float(vals[parent][0][cls_idx]) / p_sum
            c_prob = float(vals[child][0][cls_idx]) / c_sum
            totals[feat_idx] += (c_prob - p_prob)

    n_trees = max(1, len(rf_model.estimators_))
    means = (totals / n_trees) * 100.0
    out = []
    for i, f_name in enumerate(feat_names):
        val = round(float(means[i]), 2)
        out.append({
            "feature": f_name,
            "label": _FEAT_LABELS.get(f_name, f_name),
            "input_value": round(float(x_arr[0][i]), 1),
            "contribution_pct": val,
            "direction": "positive" if val >= 0 else "negative",
        })
    out.sort(key=lambda d: abs(d["contribution_pct"]), reverse=True)
    return out


def compute_farmer_recommendations(
    land_acres: float = 3.0,
    soil_n: float = 85.0,
    soil_p: float = 45.0,
    soil_k: float = 42.0,
    soil_ph: float = 6.5,
    soil_type: str = "Clay Loam",
    irrigation: str = "drip",
    budget_inr: float = 65000.0,
    previous_crop: Optional[str] = None,
    temp_c: float = 26.5,
    humidity: float = 65.0,
    rainfall_annual: float = 950.0,
    w_suit: float = 0.45,
    w_profit: float = 0.35,
    w_risk: float = 0.20,
    lat: float = 12.9716,
    lon: float = 77.5946,
    state: str = "Karnataka",
    district: str = "Bengaluru",
    alerts: list = None,
    hist_5yr_rain: Optional[float] = None,
    hist_5yr_temp: Optional[float] = None,
    season_override: Optional[str] = None,
    fert_cost_mult: float = 1.0,
    labour_cost_mult: float = 1.0,
    irrigation_cost_mult: float = 1.0,
    transport_cost_mult: float = 1.0,
    selling_price_mult: float = 1.0,
    yield_mult: float = 1.0,
) -> Dict[str, Any]:
    """
    Computes recommendations across 3 sections:
    A) Top 5 recommended crops overall
    B) Top 3 for current weather
    C) Top 3 alternatives with conditions and actions
    """
    # Evaluate previous standing crop impact if provided
    rotation_info = None
    effective_n, effective_p, effective_k = soil_n, soil_p, soil_k
    if previous_crop and previous_crop.strip():
        rotation_info = evaluate_crop_rotation(previous_crop.strip(), soil_n, soil_p, soil_k)
        effective_n = rotation_info["adjusted_npk"]["n"]
        effective_p = rotation_info["adjusted_npk"]["p"]
        effective_k = rotation_info["adjusted_npk"]["k"]

    rf_bundle = get_crop_rf_model()
    eco_df, price_df = load_economics_and_prices()

    # Model inference
    feature_cols = rf_bundle["feature_names"] if rf_bundle else ["N", "P", "K", "temperature", "humidity", "ph", "rainfall"]
    input_row = pd.DataFrame([{
        "N": effective_n,
        "P": effective_p,
        "K": effective_k,
        "temperature": temp_c,
        "humidity": humidity,
        "ph": soil_ph,
        "rainfall": min(300.0, max(20.0, rainfall_annual / 4.0))  # Seasonal rainfall estimate
    }])[feature_cols]

    suitability_map: Dict[str, float] = {}
    if rf_bundle and "model" in rf_bundle:
        rf_model = rf_bundle["model"]
        probs = rf_model.predict_proba(input_row)[0]
        classes = rf_bundle["classes"]
        for cls_name, prob in zip(classes, probs):
            suitability_map[cls_name.lower().strip()] = float(prob)

    # Irrigation efficiency score
    irr_scores = {"drip": 0.95, "borewell": 0.80, "canal": 0.70, "sprinkler": 0.85, "rainfed": 0.35, "none": 0.15}
    irr_efficiency = irr_scores.get(irrigation.lower(), 0.50)

    # Process all available crop profiles
    all_candidates = []
    price_lookup = {row["crop"]: row for _, row in price_df.iterrows()}

    for _, eco in eco_df.iterrows():
        crop_id = str(eco["crop"]).lower().strip()
        display_name = str(eco["display_name"])
        kannada_name = str(eco.get("kannada_name", display_name))

        # Suitability score from RF model or pedological heuristic
        suit_score = suitability_map.get(crop_id, 0.05)

        # Agronomic tolerance score (environmental distance)
        ideal_ph = float(eco.get("ideal_ph", 6.5))
        ph_diff = abs(soil_ph - ideal_ph)
        ph_fit = max(0.0, 1.0 - (ph_diff / 2.5))
        
        # NPK distance fit
        ideal_n, ideal_p, ideal_k = float(eco["ideal_n"]), float(eco["ideal_p"]), float(eco["ideal_k"])
        n_fit = max(0.0, 1.0 - abs(effective_n - ideal_n) / 120.0)
        p_fit = max(0.0, 1.0 - abs(effective_p - ideal_p) / 80.0)
        k_fit = max(0.0, 1.0 - abs(effective_k - ideal_k) / 80.0)
        agro_fit = (ph_fit * 0.40) + (n_fit * 0.20) + (p_fit * 0.20) + (k_fit * 0.20)

        # Max RF probability for relative scaling
        max_prob = max(suitability_map.values()) if suitability_map else 0.05
        rf_relative = suit_score / max(0.01, max_prob)
        final_suit_score = (rf_relative * 0.65) + (agro_fit * 0.35)

        # Regional, Agro-Climatic & Policy Constraint Check
        state_str = str(state).lower()
        district_str = str(district).lower()
        is_karnataka = "karnataka" in state_str or (11.5 <= float(lat) <= 18.5 and 74.0 <= float(lon) <= 78.6)
        is_bengaluru_zone = "bengaluru" in district_str or "bangalore" in district_str or (12.5 <= float(lat) <= 13.5 and 77.0 <= float(lon) <= 78.0)

        is_regional_mismatch = False
        is_policy_excluded = (crop_id == "tobacco")
        if is_karnataka and crop_id in ["jute", "apple", "lentil"]:
            is_regional_mismatch = True
        elif is_bengaluru_zone and crop_id in ["jute", "apple", "cotton", "lentil"]:
            is_regional_mismatch = True

        # Current Season Alignment Check (honors user/scenario season override when provided)
        current_month = datetime.now().month
        inferred_season = "Kharif" if 6 <= current_month <= 10 else ("Rabi" if current_month in [11, 12, 1, 2, 3] else "Zaid")
        current_season = season_override.strip().capitalize() if (season_override and season_override.strip()) else inferred_season
        crop_season_str = str(eco.get("season", "All Seasons"))

        if current_season in crop_season_str or "All Seasons" in crop_season_str or "Annual" in crop_season_str:
            final_suit_score = min(1.0, final_suit_score + 0.10)
        else:
            final_suit_score = max(0.10, final_suit_score - 0.15)
        suitability_pct = round(final_suit_score * 100.0, 1)

        # Strict Chilling-Hour & Temperature Mismatch Check
        is_climate_mismatch = False
        if crop_id == "apple" and (temp_c > 20.0 or float(lat) < 27.0):
            is_climate_mismatch = True
        elif crop_id == "wheat" and temp_c > 32.0:
            is_climate_mismatch = True
        elif crop_id in ["cotton", "banana", "papaya"] and temp_c < 12.0:
            is_climate_mismatch = True
        elif crop_id in ["rice", "jute"] and (rainfall_annual < 400.0 and irrigation.lower() in ["none", "rainfed"]):
            is_climate_mismatch = True

        # Economic & yield computations (incorporating irrigation alignment & user sensitivity multipliers)
        base_yield_per_acre = float(eco.get("yield_per_acre_qtl", eco.get("yield_qtl_per_acre", 15.0)))
        yield_per_acre = round(base_yield_per_acre * max(0.3, float(yield_mult)), 2)
        sigma_y = max(0.08, 0.20 - (0.09 * irr_efficiency))
        yield_low_ac = round(yield_per_acre * (1.0 - sigma_y), 1)
        yield_high_ac = round(yield_per_acre * (1.0 + sigma_y * 0.85), 1)
        total_yield_qtl = round(yield_per_acre * land_acres, 1)

        base_cost_per_acre = float(eco.get("cost_per_acre_inr", 15000.0))
        cost_bd = _compute_cultivation_cost_breakdown(
            base_cost_per_acre,
            land_acres,
            fert_cost_mult=fert_cost_mult,
            labour_cost_mult=labour_cost_mult,
            irrigation_cost_mult=irrigation_cost_mult,
            transport_cost_mult=transport_cost_mult,
        )
        cost_per_acre = float(cost_bd["adjusted_cost_per_acre_inr"])
        total_cost_inr = float(cost_bd["adjusted_total_cost_inr"])

        # Market price lookup
        p_row = price_lookup.get(crop_id)
        if p_row is not None:
            raw_unit_price = float(p_row["modal_price"])
            volatility_std = float(p_row.get("volatility_std", 250.0))
            trend_raw = [float(p_row[f"trend_m{i}"]) * float(selling_price_mult) for i in range(1, 13)]
            price_source = "Agmarknet Mandi Feed"
        else:
            raw_unit_price = 3200.0
            volatility_std = 300.0
            trend_raw = [3200.0 * float(selling_price_mult)] * 12
            price_source = "Regional Benchmark"
        unit_price = round(raw_unit_price * max(0.3, float(selling_price_mult)), 0)

        total_revenue_inr = round(total_yield_qtl * unit_price, 0)
        net_profit_inr = round(total_revenue_inr - total_cost_inr, 0)

        # Parametric best/expected/worst scenario risk calculation from historical volatility + yield spread
        sigma_p = max(0.05 * unit_price, volatility_std)
        rev_std = float(total_revenue_inr) * math.sqrt((sigma_p / max(1.0, unit_price)) ** 2 + (sigma_y * 0.70) ** 2)
        best_case_profit_inr = int(round(net_profit_inr + 1.28 * rev_std))
        worst_case_profit_inr = int(round(net_profit_inr - 1.28 * rev_std))
        loss_probability_pct = round(min(99.0, max(1.0, (1.0 - _normal_cdf(net_profit_inr / max(1000.0, rev_std))) * 100.0)), 1)
        risk_scenarios = {
            "best_case_profit_inr": best_case_profit_inr,
            "expected_profit_inr": int(round(net_profit_inr)),
            "worst_case_profit_inr": worst_case_profit_inr,
            "loss_probability_pct": loss_probability_pct,
            "profit_range_label": f"₹{worst_case_profit_inr:,} to ₹{best_case_profit_inr:,}",
            "risk_assumption": "Parametric Gaussian simulation using 12-month APMC modal volatility_std and seasonal irrigation yield variance",
        }

        # Budget check
        exceeds_budget = bool(total_cost_inr > float(budget_inr))

        # Water need vs irrigation constraint (Enhanced with 5-Year Historical Rainfall stability)
        water_need_mm = float(eco["water_need_mm"])
        effective_annual_rain = (0.55 * rainfall_annual + 0.45 * hist_5yr_rain) if hist_5yr_rain else rainfall_annual
        water_deficit_ratio = max(0.0, (water_need_mm - effective_annual_rain) / max(1.0, water_need_mm))
        irr_risk = water_deficit_ratio * (1.0 - irr_efficiency)
        # Bonus suitability for climate-resilient crops if 5-yr rainfall indicates drought-prone zone
        if hist_5yr_rain and hist_5yr_rain < 700.0 and crop_id in ["ragi", "mothbeans", "mungbean", "chickpea", "groundnut", "jowar"]:
            final_suit_score = min(1.0, final_suit_score + 0.08)
            suitability_pct = round(final_suit_score * 100.0, 1)
        price_vol_ratio = min(1.0, (volatility_std / max(100.0, unit_price)) * 2.5)

        alert_penalty = 0.0
        if alerts:
            for alt in alerts:
                if alt.get("severity") == "high":
                    alert_penalty += 0.08
                elif alt.get("severity") == "medium":
                    alert_penalty += 0.04

        raw_risk = (irr_risk * 0.50) + (price_vol_ratio * 0.35) + (alert_penalty * 0.15)
        risk_score = round(float(np.clip(raw_risk, 0.08, 0.95)), 2)

        if risk_score <= 0.35:
            risk_badge = "Low"
            risk_color = "emerald"
        elif risk_score <= 0.65:
            risk_badge = "Medium"
            risk_color = "amber"
        else:
            risk_badge = "High"
            risk_color = "rose"

        # Feature Importance / Factor Contribution (%) for "Why this crop?"
        rain_diff = abs(rainfall_annual - water_need_mm)
        rain_fit = max(0.20, 1.0 - (rain_diff / max(600.0, water_need_mm)))
        temp_ideal = 26.0
        temp_fit = max(0.25, 1.0 - (abs(temp_c - temp_ideal) / 18.0))
        budget_ratio = min(1.0, float(budget_inr) / max(1.0, total_cost_inr))
        irr_alignment = min(1.0, 1.0 - (water_deficit_ratio * (1.0 - irr_efficiency)))

        factor_importance = {
            "soil_fit_pct": round(float(agro_fit * 100), 1),
            "rainfall_fit_pct": round(float(rain_fit * 100), 1),
            "temperature_fit_pct": round(float(temp_fit * 100), 1),
            "budget_fit_pct": round(float(budget_ratio * 100), 1),
            "irrigation_fit_pct": round(float(irr_alignment * 100), 1)
        }

        # Multi-factor Risk Scores
        drought_risk_pct = round(float(np.clip(water_deficit_ratio * (1.0 - irr_efficiency * 0.7) * 100, 8.0, 92.0)), 1)
        flood_risk_pct = round(float(np.clip(max(0.0, (rainfall_annual - 1100.0) / 750.0) * 100, 5.0, 85.0)), 1)
        price_risk_pct = round(float(np.clip(price_vol_ratio * 100, 10.0, 90.0)), 1)

        # Break-even estimations
        be_yield_qtl_ac = round(cost_per_acre / max(1.0, unit_price), 1)
        be_price_qtl = round(cost_per_acre / max(0.1, yield_per_acre), 0)
        be_total_qtl = round(total_cost_inr / max(1.0, unit_price), 1)
        safety_margin_pct = round(max(0.0, (yield_per_acre - be_yield_qtl_ac) / max(0.1, yield_per_acre) * 100), 1)
        break_even_data = {
            "break_even_yield_qtl_ac": be_yield_qtl_ac,
            "break_even_price_inr_qtl": be_price_qtl,
            "break_even_total_qtl": be_total_qtl,
            "safety_margin_pct": safety_margin_pct
        }

        # Price forecast (30 days)
        trend_up = trend_raw[-1] >= trend_raw[0] if len(trend_raw) > 1 else True
        forecast_modal = round(unit_price * (1.03 if trend_up else 0.98), 0)
        price_forecast = {
            "current_modal": round(unit_price, 0),
            "predicted_modal_30d": forecast_modal,
            "forecast_range_min": round(unit_price * 0.93, 0),
            "forecast_range_max": round(unit_price * 1.07, 0),
            "trend_direction": "Upward / Bullish (+3%)" if trend_up else "Stable / Flat"
        }

        # Why this crop reasons (exact numbers matching the card metrics)
        reasons = [
            f"Projected net profit of ₹{int(net_profit_inr):,} across {land_acres:.1f} acres (Revenue: ₹{int(total_revenue_inr):,} at Mandi modal price ₹{unit_price:,.0f}/qtl minus cultivation cost: ₹{int(total_cost_inr):,}).",
            f"Estimated total harvest of {total_yield_qtl:.1f} quintals ({yield_per_acre:.1f} qtl/acre) well-adapted to {eco['preferred_soil']} soil.",
            f"Agronomic suitability of {suitability_pct:.1f}% matching your soil pH ({soil_ph:.1f}), available NPK, and local weather."
        ]
        reasons_kn = [
            f"{land_acres:.1f} ಎಕರೆಗೆ ಅಂದಾಜು ನಿವ್ವಳ ಲಾಭ ₹{int(net_profit_inr):,} (ಆದಾಯ: ₹{int(total_revenue_inr):,} - ವೆಚ್ಚ: ₹{int(total_cost_inr):,}).",
            f"ಒಟ್ಟು ನಿರೀಕ್ಷಿತ ಇಳುವರಿ {total_yield_qtl:.1f} ಕ್ವಿಂಟಾಲ್ (ಮಾರುಕಟ್ಟೆ ಧಾರಣೆ ₹{unit_price:,.0f}/ಕ್ವಿಂಟಾಲ್).",
            f"ಮಣ್ಣಿನ pH ({soil_ph:.1f}) ಮತ್ತು ಪೋಷಕಾಂಶಗಳಿಗೆ {suitability_pct:.1f}% ಹೊಂದಾಣಿಕೆ."
        ]
        reasons_hi = [
            f"{land_acres:.1f} एकड़ के लिए अनुमानित शुद्ध लाभ ₹{int(net_profit_inr):,} (आय: ₹{int(total_revenue_inr):,} - लागत: ₹{int(total_cost_inr):,})।",
            f"कुल अनुमानित उपज {total_yield_qtl:.1f} क्विंटल (मंडी भाव ₹{unit_price:,.0f}/क्विंटल)।",
            f"मृदा pH ({soil_ph:.1f}) और पोषक तत्वों के साथ {suitability_pct:.1f}% उपयुक्तता स्कोर।"
        ]

        # Fertilizer Advice
        ideal_n, ideal_p, ideal_k = float(eco["ideal_n"]), float(eco["ideal_p"]), float(eco["ideal_k"])
        fert_advice = []

        # Nitrogen
        n_diff = ideal_n - effective_n
        if n_diff > 15:
            n_status = "deficient"
            n_tip = f"Nitrogen deficit: apply {round(n_diff * 2.17, 0)} kg Urea in 2-3 split doses."
        elif n_diff < -25:
            n_status = "excess"
            n_tip = "Nitrogen surplus: avoid supplemental urea to prevent lodging."
        else:
            n_status = "optimal"
            n_tip = "Optimal nitrogen levels; maintain organic mulch and basal dosage."
        fert_advice.append({
            "nutrient": "Nitrogen (N)",
            "current": round(effective_n, 1),
            "ideal_min": round(ideal_n * 0.85, 1),
            "ideal_max": round(ideal_n * 1.15, 1),
            "status": n_status,
            "advice": n_tip
        })

        # Phosphorus
        p_diff = ideal_p - effective_p
        if p_diff > 15:
            p_status = "deficient"
            p_tip = f"Phosphorus deficit: apply {round(p_diff * 6.25, 0)} kg Single Super Phosphate (SSP) at basal sowing."
        elif p_diff < -25:
            p_status = "excess"
            p_tip = "Phosphorus surplus: skip basal phosphate fertilizer this cycle."
        else:
            p_status = "optimal"
            p_tip = "Optimal root-zone phosphorus available for early establishment."
        fert_advice.append({
            "nutrient": "Phosphorus (P)",
            "current": round(effective_p, 1),
            "ideal_min": round(ideal_p * 0.85, 1),
            "ideal_max": round(ideal_p * 1.15, 1),
            "status": p_status,
            "advice": p_tip
        })

        # Potassium
        k_diff = ideal_k - effective_k
        if k_diff > 15:
            k_status = "deficient"
            k_tip = f"Potassium deficit: top-dress {round(k_diff * 1.67, 0)} kg Muriate of Potash (MOP) during grain fill."
        elif k_diff < -25:
            k_status = "excess"
            k_tip = "High potassium reserves; no supplemental potash required."
        else:
            k_status = "optimal"
            k_tip = "Optimal potassium levels supporting drought and disease resistance."
        fert_advice.append({
            "nutrient": "Potassium (K)",
            "current": round(effective_k, 1),
            "ideal_min": round(ideal_k * 0.85, 1),
            "ideal_max": round(ideal_k * 1.15, 1),
            "status": k_status,
            "advice": k_tip
        })

        # Calendar
        dur = int(eco["duration_days"])
        crop_season_name = str(eco.get("season", "Kharif"))
        if "kharif" in crop_season_name.lower():
            sowing_window = "Kharif: June 15 – July 25 (Monsoon onset)"
            sowing_window_kn = "ಖಾರೀಫ್: ಜೂನ್ 15 – ಜುಲೈ 25 (ಮುಂಗಾರು ಆರಂಭ)"
        elif "rabi" in crop_season_name.lower():
            sowing_window = "Rabi: Oct 15 – Nov 20 (Post-monsoon cool)"
            sowing_window_kn = "ರಬಿ: ಅಕ್ಟೋಬರ್ 15 – ನವೆಂಬರ್ 20 (ಹಿಂಗಾರು)"
        else:
            sowing_window = f"{crop_season_name}: Feb 15 – Mar 25 (Summer/Zaid)"
            sowing_window_kn = f"{crop_season_name}: ಫೆಬ್ರವರಿ 15 – ಮಾರ್ಚ್ 25 (ಬೇಸಿಗೆ)"

        rotation_suggest = (
            "Follow with a nitrogen-fixing pulse (Chickpea/Gram or Moong) to regenerate soil fertility and break monoculture pest cycles."
            if crop_id not in ["chickpea", "lentil", "blackgram", "mungbean"]
            else "Follow with a heavy feeder cereal (Maize or Wheat) to leverage residual nitrogen fixed by legumes."
        )
        rotation_suggest_kn = (
            "ಮುಂದಿನ ಋತುವಿನಲ್ಲಿ ಮಣ್ಣಿನ ಫಲವತ್ತತೆ ಹೆಚ್ಚಿಸಲು ದ್ವಿದಳ ಧಾನ್ಯಗಳನ್ನು (ಕಡಲೆ ಅಥವಾ ಹೆಸರು) ಬೆಳೆಯಿರಿ."
            if crop_id not in ["chickpea", "lentil", "blackgram", "mungbean"]
            else "ದ್ವಿದಳ ಧಾನ್ಯಗಳಿಂದ ಸ್ಥಿರಗೊಂಡ ಸಾರಜನಕವನ್ನು ಬಳಸಿಕೊಳ್ಳಲು ಮೆಕ್ಕೆಜೋಳ ಅಥವಾ ಗೋಧಿ ಬೆಳೆಯಿರಿ."
        )

        calendar = [
            {"stage": "Sowing & Basal Nutrients", "days": f"Days 0 - {int(dur*0.15)}", "action": "Seed treatment, basal DAP/compost application"},
            {"stage": "Vegetative & Weeding", "days": f"Days {int(dur*0.15)} - {int(dur*0.45)}", "action": "First split Urea application, weed suppression"},
            {"stage": "Flowering & Fruit Set", "days": f"Days {int(dur*0.45)} - {int(dur*0.75)}", "action": "Critical irrigation window, pest monitoring"},
            {"stage": "Maturity & Harvest", "days": f"Days {int(dur*0.75)} - {dur}", "action": "Field drying, harvest and storage prep"}
        ]

        months_list = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
        historical_prices = [
            {"month": months_list[i % 12], "price": float(trend_raw[i]) if i < len(trend_raw) else float(unit_price)}
            for i in range(12)
        ]

        # Infeasible water constraint flag
        is_water_infeasible = bool(irrigation.lower() in ["none", "rainfed"] and water_need_mm >= 1100 and rainfall_annual < 800)

        # Per-crop Tree SHAP / Feature Contributions
        rf_model_obj = rf_bundle["model"] if (rf_bundle and "model" in rf_bundle) else None
        rf_classes = list(rf_bundle["classes"]) if (rf_bundle and "classes" in rf_bundle) else []
        tree_contribs = compute_rf_tree_contributions(rf_model_obj, input_row, rf_classes, crop_id)
        shap_method = "RandomForest Tree Path (Exact Sabbas)"
        if not tree_contribs:
            shap_method = "Agronomic Deviation Model"
            tree_contribs = [
                {"feature": "soil", "label": "Soil NPK Match", "input_value": round(effective_n, 1), "contribution_pct": round((agro_fit - 0.5) * 40.0, 1), "direction": "positive" if agro_fit >= 0.5 else "negative"},
                {"feature": "rainfall", "label": "Rainfall Fit", "input_value": round(rainfall_annual, 1), "contribution_pct": round((rain_fit - 0.5) * 35.0, 1), "direction": "positive" if rain_fit >= 0.5 else "negative"},
                {"feature": "temperature", "label": "Temperature Fit", "input_value": round(temp_c, 1), "contribution_pct": round((temp_fit - 0.5) * 25.0, 1), "direction": "positive" if temp_fit >= 0.5 else "negative"},
                {"feature": "budget", "label": "Budget Headroom", "input_value": round(float(budget_inr), 0), "contribution_pct": round((budget_ratio - 0.5) * 30.0, 1), "direction": "positive" if budget_ratio >= 0.5 else "negative"},
                {"feature": "irrigation", "label": "Water / Irrigation", "input_value": round(irr_efficiency * 100, 0), "contribution_pct": round((irr_alignment - 0.5) * 28.0, 1), "direction": "positive" if irr_alignment >= 0.5 else "negative"},
            ]

        fit_tier = (
            "Strong Fit"
            if (suitability_pct >= 72.0 and not is_regional_mismatch and not is_climate_mismatch)
            else ("Possible Fit" if suitability_pct >= 50.0 else "Weak Fit")
        )
        supporting_conditions = [
            f"Soil pH {soil_ph:.1f} vs ideal {ideal_ph:.1f} ({round(ph_fit * 100)}% match)",
            f"Effective NPK ({effective_n:.0f}/{effective_p:.0f}/{effective_k:.0f}) aligns with crop demand ({round(agro_fit * 100)}% fit)",
            f"{irrigation.title()} water efficiency ({round(irr_efficiency * 100)}%) supports {yield_low_ac}–{yield_high_ac} qtl/ac yield",
        ]
        unsuitable_conditions = []
        improvement_actions = []
        if ph_fit < 0.7:
            unsuitable_conditions.append(f"Soil pH {soil_ph:.1f} deviates from optimal {ideal_ph:.1f}")
            improvement_actions.append("Apply agricultural lime (acidic) or gypsum + FYM (alkaline) 15 days pre-sowing.")
        if water_deficit_ratio > 0.30 and irr_efficiency < 0.70:
            unsuitable_conditions.append(f"Seasonal moisture gap of {round(water_deficit_ratio * 100)}% under {irrigation} irrigation")
            improvement_actions.append("Adopt drip/micro-sprinkler irrigation to lift water-use efficiency and stabilize yield.")
        if exceeds_budget:
            unsuitable_conditions.append(f"Cultivation cost ₹{int(total_cost_inr):,} exceeds ₹{int(float(budget_inr)):,} budget")
            improvement_actions.append("Leverage PM-KISAN / KCC working capital or allocate fewer acres to remain cash-safe.")
        if not unsuitable_conditions:
            unsuitable_conditions.append("No major agronomic blockers under current plot conditions.")
            improvement_actions.append("Maintain split NPK dosing at 30 DAS & 60 DAS with preventive IPM scouting.")
        why_not_recommended = "; ".join(unsuitable_conditions) if fit_tier == "Weak Fit" or exceeds_budget else None

        all_candidates.append({
            "crop": crop_id,
            "crop_key": crop_id,
            "name": display_name,
            "display_name": display_name,
            "kannada_name": kannada_name,
            "suitability_pct": suitability_pct,
            "fit_tier": fit_tier,
            "raw_suitability": final_suit_score,
            "climate_mismatch": is_climate_mismatch,
            "is_regional_mismatch": is_regional_mismatch,
            "is_policy_excluded": is_policy_excluded,
            "yield_per_acre_qtl": yield_per_acre,
            "yield_range_qtl_ac": {
                "low": yield_low_ac,
                "expected": yield_per_acre,
                "high": yield_high_ac,
                "unit": "qtl/acre",
                "source": "data/crop_economics.csv + irrigation yield-response model",
            },
            "total_yield_qtl": total_yield_qtl,
            "cost_per_acre_inr": cost_per_acre,
            "total_cost_inr": total_cost_inr,
            "cost_breakdown": cost_bd,
            "unit_price_inr": unit_price,
            "total_revenue_inr": total_revenue_inr,
            "net_profit_inr": net_profit_inr,
            "exceeds_budget": exceeds_budget,
            "is_water_infeasible": is_water_infeasible,
            "risk_score": risk_score,
            "risk_badge": risk_badge,
            "risk_level": risk_badge,
            "risk_color": risk_color,
            "risk_scenarios": risk_scenarios,
            "supporting_conditions": supporting_conditions,
            "unsuitable_conditions": unsuitable_conditions,
            "improvement_actions": improvement_actions,
            "why_not_recommended": why_not_recommended,
            "risk_factors": {
                "drought_risk_pct": drought_risk_pct,
                "flood_risk_pct": flood_risk_pct,
                "price_risk_pct": price_risk_pct,
                "water_deficit_pct": round(water_deficit_ratio * 100, 1),
                "price_volatility_pct": round(price_vol_ratio * 100, 1),
                "weather_alert_penalty": round(alert_penalty * 100, 1)
            },
            "factor_importance": factor_importance,
            "shap_contributions": tree_contribs[:6],
            "shap_method": shap_method,
            "break_even": break_even_data,
            "break_even_yield_qtl_ac": be_yield_qtl_ac,
            "break_even_price_inr_qtl": be_price_qtl,
            "break_even_total_qtl": be_total_qtl,
            "price_forecast": price_forecast,
            "sowing_window": sowing_window,
            "sowing_window_kn": sowing_window_kn,
            "rotation_suggestion": rotation_suggest,
            "rotation_suggestion_kn": rotation_suggest_kn,
            "fertilizer_schedule": [
                {"stage": "Basal Application", "days": "Day 0 (Sowing)", "desc": "100% P & K + 33% N applied at land preparation"},
                {"stage": "Vegetative Growth", "days": "Day 30", "desc": "33% N top-dressed after first manual or mechanical weeding"},
                {"stage": "Flowering & Grain Set", "days": "Day 60", "desc": "Remaining 34% N + micronutrient foliar spray (Zinc/Boron)"}
            ],
            "irrigation_schedule": [
                {"stage": "Initial / Sowing", "frequency": "Days 0-10", "guidance": "Light soaking to ensure optimal seedling emergence"},
                {"stage": "Vegetative Tillering", "frequency": "Every 7-10 days", "guidance": "Moderate irrigation maintaining root-zone moisture"},
                {"stage": "Critical Flowering & Fill", "frequency": "Every 5-7 days", "guidance": "Critical watering window; moisture stress causes yield drop"}
            ],
            "season": str(eco["season"]),
            "duration_days": dur,
            "water_need_level": str(eco["water_need_level"]),
            "water_need_mm": water_need_mm,
            "rotation_category": str(eco["rotation_category"]),
            "reasons": reasons,
            "reasons_kn": reasons_kn,
            "reasons_hi": reasons_hi,
            "fertilizer_advice": fert_advice,
            "calendar": calendar,
            "growth_calendar": calendar,
            "price_trend": trend_raw,
            "historical_prices": historical_prices,
            "price_source": price_source
        })

    # Ranking formula across all candidates
    max_profit = max([c["net_profit_inr"] for c in all_candidates], default=1.0)
    min_profit = min([c["net_profit_inr"] for c in all_candidates], default=0.0)
    profit_range = max(1.0, max_profit - min_profit)

    # Multi-Objective Ranking Formula:
    # Final Score = 0.45(Agronomic Suitability) + 0.35(Net Profit Potential) - 0.20(Water & Climate Risk)
    for c in all_candidates:
        norm_profit = max(0.0, (c["net_profit_inr"] - min_profit) / profit_range)
        norm_suit = c["raw_suitability"]

        raw_composite = (
            float(w_suit) * norm_suit +
            float(w_profit) * norm_profit -
            float(w_risk) * c["risk_score"]
        )
        # Normalize cleanly to [0, 100] score while preserving strict ordering
        score_val = round(float(np.clip((raw_composite + float(w_risk)) * (100.0 / max(0.01, float(w_suit) + float(w_profit) + float(w_risk))), 0.0, 100.0)), 2)
        c["composite_score"] = score_val
        c["score_components"] = {
            "agronomic_suitability_0_100": round(float(norm_suit * 100.0), 1),
            "economic_profit_0_100": round(float(norm_profit * 100.0), 1),
            "risk_safety_0_100": round(float((1.0 - c["risk_score"]) * 100.0), 1),
            "overall_decision_score": score_val,
        }

    # Strict Post-ML Hard Filtering before ranking:
    # 1. Drop policy-excluded crops (e.g., Tobacco)
    # 2. Drop crops with climate / chilling-hour mismatch (e.g., Apple in warm/tropical zones)
    # 3. Drop crops with regional / agro-climatic mismatch
    # 4. Drop crops exceeding budget or water feasibility
    # 5. Drop Weak Fit (< 50% suitability) unless pool < 5, and always sort Strong/Possible Fit ahead of Weak Fit
    viable_candidates = [
        c for c in all_candidates
        if not c["exceeds_budget"]
        and not c.get("is_water_infeasible", False)
        and not c.get("climate_mismatch", False)
        and not c.get("is_regional_mismatch", False)
        and not c.get("is_policy_excluded", False)
    ]
    working_pool = viable_candidates if viable_candidates else [
        c for c in all_candidates
        if not c.get("climate_mismatch", False)
        and not c.get("is_regional_mismatch", False)
        and not c.get("is_policy_excluded", False)
    ]

    working_pool.sort(key=lambda x: (0 if x.get("fit_tier") != "Weak Fit" else 1, -x["composite_score"]))
    top_5 = list(working_pool[:5])
    if len(top_5) < 5:
        remaining = [
            c for c in all_candidates
            if c not in top_5
            and not c.get("climate_mismatch", False)
            and not c.get("is_regional_mismatch", False)
            and not c.get("is_policy_excluded", False)
        ]
        remaining.sort(key=lambda x: (0 if not x["exceeds_budget"] else 1, 0 if x.get("fit_tier") != "Weak Fit" else 1, -x["composite_score"]))
        top_5.extend(remaining[:5 - len(top_5)])
    top_3 = top_5[:3]

    # Build Head-to-Head "Why #1 Beat #2" Breakdown
    why_rank1_beat_rank2 = None
    if len(top_5) >= 2:
        c1, c2 = top_5[0], top_5[1]
        why_rank1_beat_rank2 = {
            "rank1_name": c1["display_name"],
            "rank2_name": c2["display_name"],
            "score_margin": round(float(c1["composite_score"] - c2["composite_score"]), 2),
            "suitability_delta_pct": round(float(c1["suitability_pct"] - c2["suitability_pct"]), 1),
            "profit_delta_inr": int(round(c1["net_profit_inr"] - c2["net_profit_inr"])),
            "risk_delta_pct": round(float((c2["risk_score"] - c1["risk_score"]) * 100.0), 1),
            "summary": (
                f"{c1['display_name']} outperformed {c2['display_name']} by +{round(c1['composite_score'] - c2['composite_score'], 1)} pts "
                f"({'+' if c1['suitability_pct'] >= c2['suitability_pct'] else ''}{round(c1['suitability_pct'] - c2['suitability_pct'], 1)}% suitability, "
                f"{'+' if c1['net_profit_inr'] >= c2['net_profit_inr'] else '-'}₹{abs(int(c1['net_profit_inr'] - c2['net_profit_inr'])):,} profit margin)."
            ),
        }

    # Section B: Top 3 for Current Weather (excludes regional, climate, and policy violations)
    weather_sorted = sorted(
        [
            c for c in all_candidates
            if not c.get("is_regional_mismatch", False)
            and not c.get("climate_mismatch", False)
            and not c.get("is_policy_excluded", False)
        ],
        key=lambda x: (
            1.0 - abs(x.get("water_need_mm", 600) - rainfall_annual) / 1500.0 +
            x.get("raw_suitability", 0.0)
        ),
        reverse=True
    )
    weather_fit_crops = weather_sorted[:3]

    # Section C: Top 3 Conditional Alternatives
    alternative_crops = []

    # Alternative 1: Drip upgrade if currently rainfed / flood
    if irrigation.lower() in ["none", "rainfed", "canal"]:
        alternative_crops.append({
            "crop": "banana_or_cotton",
            "display_name": "Commercial Cash Crops (Banana / Cotton)",
            "kannada_name": "ವಾಣಿಜ್ಯ ಬೆಳೆಗಳು (ಬಾಳೆ / ಹತ್ತಿ)",
            "condition": "Upgrade to Micro-Drip Irrigation",
            "condition_kn": "ಹನಿ ನೀರಾವರಿ ಅಳವಡಿಕೆ",
            "action_required": "Install pressure-compensating drip system with PMKSY (50-70% government subsidy).",
            "action_required_kn": "ಪ್ರಧಾನ ಮಂತ್ರಿ ಕೃಷಿ ಸಿಂಚಾಯಿ ಯೋಜನೆಯಡಿ ಸಬ್ಸಿಡಿ ಪಡೆದು ಹನಿ ನೀರಾವರಿ ಅಳವಡಿಸಿ.",
            "potential_benefit": "Cuts water usage by 45%, avoids drought shock, and boosts net profit by +35% to ₹65,000+/acre.",
            "potential_benefit_kn": "ನೀರಿನ ಬಳಕೆಯನ್ನು 45% ಕಡಿಮೆ ಮಾಡಿ ಎಕರೆಗೆ ₹65,000 ಕ್ಕೂ ಹೆಚ್ಚು ನಿವ್ವಳ ಲಾಭ ಗಳಿಸಿ."
        })

    # Alternative 2: Budget expansion for highest profit excluded crop
    budget_excluded = [c for c in all_candidates if c["exceeds_budget"]]
    if budget_excluded:
        budget_excluded.sort(key=lambda x: x["net_profit_inr"], reverse=True)
        top_excluded = budget_excluded[0]
        deficit = int(top_excluded["total_cost_inr"] - budget_inr)
        alternative_crops.append({
            "crop": top_excluded["crop"],
            "display_name": top_excluded["display_name"],
            "kannada_name": top_excluded["kannada_name"],
            "condition": f"Expand Working Capital by ₹{deficit:,}",
            "condition_kn": f"ಬಂಡವಾಳವನ್ನು ₹{deficit:,} ರಷ್ಟು ಹೆಚ್ಚಿಸಿ",
            "action_required": f"Avail Kisan Credit Card (KCC) 7% interest subvention loan or Nabard credit line for {top_excluded['display_name']}.",
            "action_required_kn": f"ಕಿಸಾನ್ ಕ್ರೆಡಿಟ್ ಕಾರ್ಡ್ (KCC) ಮೂಲಕ ಅಲ್ಪಾವಧಿ ಸಾಲ ಪಡೆದು {top_excluded['kannada_name']} ಬೆಳೆಯಿರಿ.",
            "potential_benefit": f"Unlocks high-value harvest projected at ₹{int(top_excluded['total_revenue_inr']):,} with ₹{int(top_excluded['net_profit_inr']):,} net profit.",
            "potential_benefit_kn": f"₹{int(top_excluded['net_profit_inr']):,} ನಿವ್ವಳ ಲಾಭ ಗಳಿಸುವ ಅವಕಾಶ."
        })

    # Alternative 3: Soil Nutrient Enrichment
    alternative_crops.append({
        "crop": "gram_or_maize",
        "display_name": "Gram / Maize Synergy",
        "kannada_name": "ಕಡಲೆ / ಮುಸುಕಿನ ಜೋಳ ಮಿಶ್ರ ಹೊಂದಾಣಿಕೆ",
        "condition": "Incorporate 5 Tonnes Farmyard Manure & Biofertilizers",
        "condition_kn": "5 ಟನ್ ಕೊಟ್ಟಿಗೆ ಗೊಬ್ಬರ ಮತ್ತು ಜೈವಿಕ ಗೊಬ್ಬರ ಸೇರ್ಪಡೆ",
        "action_required": "Pre-sowing soil amendment with FYM, Rhizobium (for pulses) or Azotobacter (for cereals).",
        "action_required_kn": "ಬಿತ್ತನೆಗೆ ಮುನ್ನ ತಿಪ್ಪೆ ಗೊಬ್ಬರ ಮತ್ತು ರೈಜೋಬಿಯಂ ಜೈವಿಕ ಗೊಬ್ಬರ ನೀಡಿ ಮಣ್ಣು ಹದಗೊಳಿಸಿ.",
        "potential_benefit": "Increases soil cation exchange capacity, reduces synthetic urea needs by 2 bags, and boosts yield by 15-20%.",
        "potential_benefit_kn": "ಇಳುವರಿ 15-20% ಹೆಚ್ಚುತ್ತದೆ ಮತ್ತು 2 ಚೀಲ ಯೂರಿಯಾ ಗೊಬ್ಬರದ ವೆಚ್ಚ ಉಳಿತಾಯವಾಗುತ್ತದೆ."
    })

    excluded_crops = [
        {"crop": c["display_name"], "cost": c["total_cost_inr"], "budget": budget_inr}
        for c in all_candidates if c["exceeds_budget"]
    ]

    importances = rf_bundle.get("feature_importances", {
        "rainfall": 0.22, "humidity": 0.22, "K": 0.18, "P": 0.15, "N": 0.10, "temperature": 0.08, "ph": 0.05
    }) if rf_bundle else {}

    explainability = sorted(
        [{"feature": k, "importance": round(v * 100, 1), "importance_pct": round(v * 100, 1)} for k, v in importances.items()],
        key=lambda x: x["importance"],
        reverse=True
    )

    policy_excluded = [
        {"crop": c["display_name"], "reason": "Policy Excluded: Tobacco excluded under crop diversification guidelines"}
        for c in all_candidates if c.get("is_policy_excluded", False)
    ]

    return {
        "top_crops": top_5,
        "weather_fit_crops": weather_fit_crops,
        "alternative_crops": alternative_crops[:3],
        "all_candidates_count": len(working_pool),
        "total_evaluated": len(all_candidates),
        "excluded_by_budget": excluded_crops,
        "policy_excluded": policy_excluded,
        "excluded_count": len(excluded_crops) + len(policy_excluded),
        "weights_used": {"suitability": w_suit, "profit": w_profit, "risk": w_risk},
        "formula_display": f"Final Score = {w_suit:.2f}(Agronomic Suitability) + {w_profit:.2f}(Net Profit Potential) - {w_risk:.2f}(Water & Climate Risk)",
        "why_rank1_beat_rank2": why_rank1_beat_rank2,
        "explainability": explainability,
        "inputs_summary": {
            "land_acres": land_acres,
            "soil_n": effective_n,
            "soil_p": effective_p,
            "soil_k": effective_k,
            "soil_ph": soil_ph,
            "soil_type": soil_type,
            "irrigation": irrigation,
            "budget_inr": budget_inr,
            "previous_crop": previous_crop,
            "season": current_season
        }
    }
