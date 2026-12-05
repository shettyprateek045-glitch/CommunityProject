"""
Fertilizer Plan & Nutrient Gap Engine
Computes:
- Per-acre and whole-farm macro-nutrient deficits (Delta N, Delta P, Delta K)
- Commercial fertilizer conversion: DAP (18-46-0), Urea (46-0-0), MOP (0-0-60), and Farm Yard Manure (FYM)
- Step-by-step mathematical formulas behind each number
- User-editable pricing table
- Extreme pH detection & corrective soil amendment guidelines (Lime vs Gypsum)
"""

import math
from typing import Dict, Any, Optional

# Standard target NPK nutrient requirements (kg/acre) for Indian crops
CROP_NUTRIENT_TARGETS: Dict[str, Dict[str, float]] = {
    "rice": {"target_n": 40.0, "target_p": 20.0, "target_k": 20.0, "opt_ph_min": 5.5, "opt_ph_max": 7.0},
    "wheat": {"target_n": 50.0, "target_p": 25.0, "target_k": 18.0, "opt_ph_min": 6.0, "opt_ph_max": 7.5},
    "maize": {"target_n": 48.0, "target_p": 24.0, "target_k": 20.0, "opt_ph_min": 5.8, "opt_ph_max": 7.5},
    "cotton": {"target_n": 45.0, "target_p": 20.0, "target_k": 25.0, "opt_ph_min": 6.0, "opt_ph_max": 8.0},
    "sugarcane": {"target_n": 100.0, "target_p": 45.0, "target_k": 50.0, "opt_ph_min": 6.5, "opt_ph_max": 8.0},
    "chickpea": {"target_n": 10.0, "target_p": 25.0, "target_k": 15.0, "opt_ph_min": 6.0, "opt_ph_max": 7.8},
    "soyabean": {"target_n": 12.0, "target_p": 30.0, "target_k": 20.0, "opt_ph_min": 6.0, "opt_ph_max": 7.2},
    "sunflower": {"target_n": 36.0, "target_p": 26.0, "target_k": 20.0, "opt_ph_min": 6.0, "opt_ph_max": 7.5},
    "ragi": {"target_n": 32.0, "target_p": 18.0, "target_k": 16.0, "opt_ph_min": 5.5, "opt_ph_max": 7.5},
    "groundnut": {"target_n": 15.0, "target_p": 28.0, "target_k": 20.0, "opt_ph_min": 5.8, "opt_ph_max": 7.4},
    "pigeonpeas": {"target_n": 14.0, "target_p": 26.0, "target_k": 16.0, "opt_ph_min": 6.0, "opt_ph_max": 7.5},
    "tomato": {"target_n": 60.0, "target_p": 35.0, "target_k": 40.0, "opt_ph_min": 6.0, "opt_ph_max": 7.0},
    "banana": {"target_n": 80.0, "target_p": 30.0, "target_k": 90.0, "opt_ph_min": 6.0, "opt_ph_max": 7.5},
    "watermelon": {"target_n": 40.0, "target_p": 22.0, "target_k": 32.0, "opt_ph_min": 5.8, "opt_ph_max": 7.2},
    "default": {"target_n": 40.0, "target_p": 20.0, "target_k": 20.0, "opt_ph_min": 6.0, "opt_ph_max": 7.5}
}

def _split_bags_exact(total_bags: int, ratios=(0.34, 0.33, 0.33)) -> tuple[int, int, int]:
    """Splits an integer total bag count into 3 integer stages whose sum ALWAYS equals total_bags."""
    total = max(0, int(total_bags))
    if total == 0:
        return (0, 0, 0)
    raw = [total * r for r in ratios]
    floors = [int(math.floor(v)) for v in raw]
    rem = total - sum(floors)
    order = sorted(range(len(ratios)), key=lambda i: raw[i] - floors[i], reverse=True)
    for idx in order[:rem]:
        floors[idx] += 1
    return (floors[0], floors[1], floors[2])

DEFAULT_FERT_PRICES = {
    "urea_50kg_bag": 268.0,      # Standard subsidized Urea 45/50kg
    "dap_50kg_bag": 1350.0,      # Di-ammonium Phosphate 50kg
    "mop_50kg_bag": 1700.0,      # Muriate of Potash 50kg
    "fym_per_ton": 1200.0        # Well-decomposed cow dung / FYM
}

def calculate_fertilizer_plan(
    crop: str,
    soil_n: float,
    soil_p: float,
    soil_k: float,
    soil_ph: float,
    land_acres: float = 1.0,
    prices: Optional[Dict[str, float]] = None
) -> Dict[str, Any]:
    """
    Computes precise commercial fertilizer dosages based on the standard ICAR / KAU formula:
    1. Phosphorus supplied first through DAP (which also carries 18% N).
    2. Remaining Nitrogen deficit supplied through Urea (46% N).
    3. Potassium deficit supplied through MOP (60% K2O).
    """
    crop_clean = str(crop).lower().strip()
    target = CROP_NUTRIENT_TARGETS.get(crop_clean, CROP_NUTRIENT_TARGETS["default"])

    price_tbl = DEFAULT_FERT_PRICES.copy()
    if prices:
        for k, v in prices.items():
            if k in price_tbl and v > 0:
                price_tbl[k] = float(v)

    acres = max(0.1, float(land_acres))

    # Convert available soil test values (kg/ha) to estimated available root-zone nutrients per acre (factor ~ 0.40)
    # Soil Health Card values in kg/ha: 1 hectare = 2.471 acres.
    avail_n_per_acre = (soil_n / 2.471) * 0.50  # 50% seasonal availability factor
    avail_p_per_acre = (soil_p / 2.471) * 0.40  # 40% availability factor
    avail_k_per_acre = (soil_k / 2.471) * 0.60  # 60% availability factor

    # Nutrient Gaps per acre (kg/acre)
    gap_n_per_acre = max(0.0, target["target_n"] - avail_n_per_acre)
    gap_p_per_acre = max(0.0, target["target_p"] - avail_p_per_acre)
    gap_k_per_acre = max(0.0, target["target_k"] - avail_k_per_acre)

    # Whole farm gaps (exact kg required across farm)
    total_gap_n = gap_n_per_acre * acres
    total_gap_p = gap_p_per_acre * acres
    total_gap_k = gap_k_per_acre * acres

    # 1. DAP (18% N, 46% P2O5 per 50 kg bag -> 23 kg P2O5 + 9 kg N per bag)
    total_dap_bags = math.ceil(total_gap_p / 23.0) if total_gap_p > 0 else 0
    n_from_dap_whole_farm = total_dap_bags * 9.0

    # 2. Urea (46% N per 50 kg bag -> 23 kg N per bag) after subtracting DAP's N contribution
    remaining_n_whole_farm = max(0.0, total_gap_n - n_from_dap_whole_farm)
    total_urea_bags = math.ceil(remaining_n_whole_farm / 23.0) if remaining_n_whole_farm > 0 else 0

    # 3. MOP (60% K2O per 50 kg bag -> 30 kg K2O per bag)
    total_mop_bags = math.ceil(total_gap_k / 30.0) if total_gap_k > 0 else 0

    # 4. Exact split-dose integer partitioning (sum == total_bags guaranteed)
    u_basal, u_veg, u_flower = _split_bags_exact(total_urea_bags, (0.34, 0.33, 0.33))
    m_basal, m_veg, m_flower = _split_bags_exact(total_mop_bags, (0.50, 0.0, 0.50))

    # 5. Organic Basal Manure (FYM): 2 tons per acre recommended
    total_fym_tons = round(2.0 * acres, 1)

    # Cost calculations
    cost_urea = total_urea_bags * price_tbl["urea_50kg_bag"]
    cost_dap = total_dap_bags * price_tbl["dap_50kg_bag"]
    cost_mop = total_mop_bags * price_tbl["mop_50kg_bag"]
    cost_fym = total_fym_tons * price_tbl["fym_per_ton"]
    total_fertilizer_cost = cost_urea + cost_dap + cost_mop + cost_fym

    # Extreme pH checks & guidance
    ph_status = "Optimal"
    ph_guidance = "Soil pH is within the ideal nutrient absorption range (6.0 - 7.5)."
    ph_amendment = None

    if soil_ph < 5.5:
        ph_status = "Acidic (Extreme)"
        lime_needed_qtl = round(10.0 * acres, 1)
        ph_guidance = (
            f"⚠️ Soil is strongly acidic (pH {soil_ph:.1f}). Phosphorus and calcium fixation occurs. "
            f"Recommended amendment: Apply Agricultural Lime (CaCO3) at {lime_needed_qtl} quintals for your farm "
            f"(~10 qtl/acre) 3-4 weeks before sowing during primary ploughing."
        )
        ph_amendment = {
            "type": "Lime (CaCO3)",
            "quantity_qtl": lime_needed_qtl,
            "application": "Broadcast uniformly and incorporate into top 15cm soil 3 weeks before planting."
        }
    elif soil_ph > 8.2:
        ph_status = "Alkaline / Sodic (Extreme)"
        gypsum_needed_qtl = round(8.0 * acres, 1)
        ph_guidance = (
            f"⚠️ Soil is alkaline/calcareous (pH {soil_ph:.1f}). Micronutrient lockout (Zinc, Iron) is high. "
            f"Recommended amendment: Apply Agricultural Gypsum (CaSO4·2H2O) at {gypsum_needed_qtl} quintals for your farm "
            f"(~8 qtl/acre) followed by light irrigation to leach displaced sodium ions."
        )
        ph_amendment = {
            "type": "Agricultural Gypsum (CaSO4·2H2O)",
            "quantity_qtl": gypsum_needed_qtl,
            "application": "Broadcast and mix thoroughly, followed by heavy ponding/leaching if drainage permits."
        }

    comm_fert = {
        "total_cost_inr": total_fertilizer_cost,
        "urea_bags": total_urea_bags,
        "dap_bags": total_dap_bags,
        "mop_bags": total_mop_bags,
        "fym_tons": total_fym_tons,
        "urea_cost": cost_urea,
        "dap_cost": cost_dap,
        "mop_cost": cost_mop,
        "fym_cost": cost_fym
    }

    ph_alert_dict = {
        "warning": ph_status != "Optimal",
        "status": ph_status,
        "amendment_needed": ph_amendment["type"] if ph_amendment else "None required",
        "guidance": ph_guidance
    }

    return {
        "status": "success",
        "crop": crop,
        "acres": acres,
        "land_acres": acres,
        "soil_n": round(soil_n, 1),
        "soil_p": round(soil_p, 1),
        "soil_k": round(soil_k, 1),
        "soil_ph": soil_ph,
        "target_n_kg": round(target["target_n"] * acres, 1),
        "commercial_fertilizers": comm_fert,
        "split_doses": {
            "basal": {"dap_bags": total_dap_bags, "mop_bags": m_basal, "urea_bags": u_basal, "fym_tons": total_fym_tons},
            "vegetative": {"dap_bags": 0, "mop_bags": m_veg, "urea_bags": u_veg},
            "flowering": {"dap_bags": 0, "mop_bags": m_flower, "urea_bags": u_flower}
        },
        "formulas_explained": [
            f"Soil test N={soil_n:.1f}, P={soil_p:.1f}, K={soil_k:.1f} kg/ha across {acres:.2f} acres -> Net whole-farm deficits: N={total_gap_n:.1f} kg, P={total_gap_p:.1f} kg, K={total_gap_k:.1f} kg.",
            f"DAP (18% N, 46% P₂O₅; 23 kg P + 9 kg N / 50kg bag): ceil({total_gap_p:.1f} / 23) = {total_dap_bags} bags (also supplies {n_from_dap_whole_farm:.1f} kg N).",
            f"Urea (46% N; 23 kg N / 50kg bag): Remaining N = max(0, {total_gap_n:.1f} - {n_from_dap_whole_farm:.1f}) = {remaining_n_whole_farm:.1f} kg -> {total_urea_bags} bags (split {u_basal} + {u_veg} + {u_flower} = {total_urea_bags} bags).",
            f"MOP (60% K₂O; 30 kg K / 50kg bag): ceil({total_gap_k:.1f} / 30) = {total_mop_bags} bags (split {m_basal} basal + {m_flower} flowering = {total_mop_bags} bags)."
        ],
        "nutrient_gap_kg_per_acre": {
            "n": round(gap_n_per_acre, 1),
            "p": round(gap_p_per_acre, 1),
            "k": round(gap_k_per_acre, 1)
        },
        "whole_farm_nutrient_gap_kg": {
            "n": round(total_gap_n, 1),
            "p": round(total_gap_p, 1),
            "k": round(total_gap_k, 1),
            "n_deficit_kg": round(total_gap_n, 1),
            "p_deficit_kg": round(total_gap_p, 1),
            "k_deficit_kg": round(total_gap_k, 1)
        },
        "ph_alert": ph_alert_dict,
        "soil_test": {
            "nitrogen_n": soil_n,
            "phosphorus_p": soil_p,
            "potassium_k": soil_k,
            "ph": soil_ph
        },
        "target_requirements_per_acre": target,
        "nutrient_gaps": {
            "per_acre_kg": {
                "n": round(gap_n_per_acre, 1),
                "p": round(gap_p_per_acre, 1),
                "k": round(gap_k_per_acre, 1)
            },
            "whole_farm_kg": {
                "n": round(total_gap_n, 1),
                "p": round(total_gap_p, 1),
                "k": round(total_gap_k, 1)
            }
        },
        "recommended_fertilizers": [
            {
                "fertilizer": "DAP (18-46-0)",
                "bags_50kg": total_dap_bags,
                "kg_total": total_dap_bags * 50,
                "price_per_bag": price_tbl["dap_50kg_bag"],
                "total_cost": cost_dap,
                "timing": "Basal application at sowing / planting time.",
                "formula_explanation": f"Supplies P deficit ({total_gap_p:.1f} kg P) via {total_dap_bags} × 50kg DAP bags (23kg P₂O₅ + 9kg N/bag = {n_from_dap_whole_farm:.1f} kg N credit)."
            },
            {
                "fertilizer": "Urea (46-0-0)",
                "bags_50kg": total_urea_bags,
                "kg_total": total_urea_bags * 50,
                "price_per_bag": price_tbl["urea_50kg_bag"],
                "total_cost": cost_urea,
                "timing": f"Exact split doses: {u_basal} bags Basal, {u_veg} bags Vegetative (30 DAS), {u_flower} bags Flowering (60 DAS).",
                "formula_explanation": f"Supplies remaining N deficit ({remaining_n_whole_farm:.1f} kg N) via {total_urea_bags} × 50kg Urea bags (23kg N/bag)."
            },
            {
                "fertilizer": "MOP / Potash (0-0-60)",
                "bags_50kg": total_mop_bags,
                "kg_total": total_mop_bags * 50,
                "price_per_bag": price_tbl["mop_50kg_bag"],
                "total_cost": cost_mop,
                "timing": f"Split: {m_basal} bags Basal + {m_flower} bags Flowering (total {total_mop_bags} bags).",
                "formula_explanation": f"Supplies K deficit ({total_gap_k:.1f} kg K) via {total_mop_bags} × 50kg MOP bags (30kg K₂O/bag)."
            },
            {
                "fertilizer": "Farm Yard Manure (FYM / Compost)",
                "bags_50kg": 0,
                "tons_total": total_fym_tons,
                "price_per_unit": price_tbl["fym_per_ton"],
                "total_cost": cost_fym,
                "timing": "Apply 3-4 weeks before sowing during last ploughing.",
                "formula_explanation": f"Standard maintenance dosage of 2 tons/acre ({total_fym_tons} tons total across {acres:.2f} acres)."
            }
        ],
        "total_cost_inr": total_fertilizer_cost,
        "ph_evaluation": {
            "status": ph_status,
            "guidance": ph_guidance,
            "amendment": ph_amendment
        },
        "pricing_table_used": price_tbl,
        "disclaimer": "Dosages are calculated using standard State Agricultural University (SAU/ICAR) nutrient recommendation formulas. Consult your local Taluk Krishi Kendra or Agriculture Officer for field-level adjustments."
    }
