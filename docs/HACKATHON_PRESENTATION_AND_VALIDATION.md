# AgroProfit AI — National Hackathon Presentation, Validation & Judge Reference

> **Honesty & Grounding Notice:** System architecture, pipeline formulas, model validation numbers, and API workflows described below reflect implemented modules in this repository (`app/` and `static/js/`). Field-trial target KPIs under the **KVK Pilot Validation Framework** represent the proposed evaluation protocol and have not yet been collected in a multi-district farmer cohort.

---

## 1. Competitive Differentiation Matrix

| Capability | Typical Student Crop App | **AgroProfit AI (Implemented)** |
| :--- | :--- | :--- |
| **Input Capture** | Manual slider entry for N, P, K, rain | **GPS + 1-Click Auto-Enrichment** via ISRIC SoilGrids v2 + Open-Meteo 12M/5Y feeds + Soil Health Card (SHC) lab override |
| **Crop Decision Logic** | Pure classifier softmax accuracy | **Multi-Objective Engine:** `0.45(Suitability) + 0.35(Net Profit) - 0.20(Risk)` + climate/policy/chilling/budget constraints |
| **Explainability (XAI)** | Top label only | Per-crop **Tree-Path SHAP contributions**, component scores (`Agronomic / Profit / Risk Safety` out of 100), Fit Tiers (`Strong / Possible / Weak`), and improvement guardrails |
| **Financial Realism** | Revenue guess per crop | **ICAR 7-Head Cost Breakdown**, break-even yield & price, parametric Best/Expected/Worst profit scenarios + downside loss risk %, exact `price × total_qtl` accounting |
| **Agronomy Actionability** | Generic paragraph text | Crop-bound **50kg Urea / DAP / MOP** bag computation (with DAP 18% N credit deducted first) + Basal/Vegetative/Flowering split schedule |
| **What-If Risk Analysis** | Static single run | Interactive **Before-vs-After Scenario Comparator** (`/api/whatif/compare`) across NPK, rain, temp, budget, market price %, fertilizer %, and labour % |
| **Rural Delivery & Audit** | English-only web page | Trilingual **EN / ಕನ್ನಡ / हिंदी** UI + Voice-first Krishi Mitra + Offline/PWA cache + **PDF / CSV / Word (.docx)** advisory export + `/model-card` + `/test-cases` |

---

## 2. Core System vs. Proposed Field Extensions

- **Verified Core System (Implemented & Tested):**
  - 7-Step guided decision wizard (`/dashboard`) backed by `app/services/decision_engine.py`, Open-Meteo weather/ET0 (`app/services/weather_service.py`), ISRIC SoilGrids + photo fusion (`app/services/soil_service.py`), APMC mandi comparisons (`app/services/mandi_service.py`), fertilizer 50kg bag planner, `/api/whatif/compare`, `/api/report/{pdf,csv,docx}`, `/model-card`, and `/test-cases`.
- **Proposed Extensions (Advisory Modules Tagged Transparently in UI):**
  - **PlantVillage Leaf Scanner:** Rapid smartphone symptom triage (should be paired with KVK pathologist confirmation before high-cost chemical intervention).
  - **Auto-Filtered Govt Schemes:** Rule-matched summary for Karnataka farmers (PM-KISAN, PMFBY, Soil Health Card, Raitha Siri, Krishi Bhagya, FRUITS ID); eligibility requires official portal verification.
  - **Longitudinal Run History:** Per-user isolated farm decision log (`/api/history`) seeded only after explicit authentication (`user_id` isolation).

---

## 3. 15-Slide National Hackathon Pitch Outline

1. **Title & Vision:** *AgroProfit AI — Grow Smarter. Predict Better. Profit More.*
2. **The Crisis:** Farmers choose crops blindly on hearsay — facing price crashes, groundwater stress, and input overspending without plot-level economics.
3. **Why Existing AI Apps Fail:** Black-box ML accuracies don't account for farm budget ceilings, chilling hours, APMC volatility, or fertilizer stoichiometry.
4. **7-Step End-to-End Solution:** From GPS tap to sowing plan, fertilizer bags, and profit scenarios in under 60 seconds.
5. **Dual-Stage Soil & Climate Fusion:** ISRIC SoilGrids + Soil Photo Texture Classifier + SHC Override + Open-Meteo ET0 & 5-year rainfall context.
6. **Hybrid Multi-Objective Optimization:** Balanced `0.45 Suitability + 0.35 Profit − 0.20 Risk` scoring with hard agro-climatic & policy exclusions (no apple in plains, no tobacco default).
7. **Financial & Risk Engine:** ICAR 7-head cultivation cost model, break-even thresholds, and parametric Best/Expected/Worst profit bounds.
8. **True Agronomy Stoichiometry:** 50kg DAP (`18% N, 46% P₂O₅`) N-credit subtracted before Urea (`46% N`) + MOP (`60% K₂O`), balanced exactly across Basal, Vegetative & Flowering splits.
9. **Interactive What-If Comparator (`/api/whatif/compare`):** Stress-testing mandi price drops (−25%) or fertilizer spikes (+30%) before sowing a single seed.
10. **Model Authenticity & Anti-Leakage Audit (`/model-card`):** Real metrics on 2,200 rows (`1,760` train / `440` test), duplicate/overlap audit, macro-F1, confusion matrix, Stratified 5-Fold CV & 8-cluster climate `GroupKFold` CV.
11. **Automated Regional Sanity Harness (`/test-cases`):** One-click execution across 10 agro-climatic scenarios (Bengaluru Urban, Mandya, Dharwad, Kolar, Kalaburagi, Udupi, Chikkamagaluru, Chitradurga, Raichur, Belagavi).
12. **Vernacular, Voice & Offline UX:** Complete English / ಕನ್ನಡ / हिंदी experience with Web Speech voice readout, PWA asset caching, and PDF/CSV/DOCX downloads.
13. **Privacy & Account Isolation:** JWT + Google OAuth authentication with strict `user_id` scoping on saved history and farm profiles.
14. **Pilot Validation Roadmap (KVK Partnership):** Two-season paired-plot validation design in Karnataka districts.
15. **Business & Public Infrastructure Scaling:** FPO SaaS, RSK/KVK kiosk integration, and AgStack / SHC API federation.

---

## 4. 10-Step Live Judge Demo Script (~3 Minutes)

1. Open `/overview` -> show **Grow Smarter. Predict Better. Profit More.** & click **Analyze My Farm** -> fast guest/login entry into `/dashboard`.
2. **Step 1 (Location):** Click **Fast Mode Detect** (or pick Bengaluru Rural / Mandya) -> resolves district + coordinates in `<1.5s`.
3. **Step 2 (Weather & ET0):** Show live Open-Meteo temperature, 7-day rain forecast, synced annual rainfall (`mm`), and bounded ET0 drip hours (`2,500 LPH/acre`).
4. **Step 3 (Soil Fusion + SHC):** Show ISRIC SoilGrids baseline + optional Soil Photo Fusion selector + Soil Health Card (SHC) quick-override modal.
5. **Step 4 & 5 (Constraints & Rotation):** Adjust Farm Size (`4.0 Acres`), Budget (`₹1,10,000`), Drip Irrigation, and equal-tile 5×2 Last Crop grid -> show live header sync.
6. **Step 6 (Hybrid Results):** Inspect Top #1 & #2 crop cards: **Strong Fit badge**, `Agronomic / Profit / Risk Safety` scores, **Yield CI**, **Tree-Path SHAP bars**, **Best/Expected/Worst profit scenarios**, and **7-head ICAR procurement + exact 50kg bag split sum**.
7. **Downloads:** Export `.docx`, `.csv`, and `.pdf` advisory reports directly from Step 6.
8. **What-If Simulator:** Open **ML Sandbox**, pull Selling Price to `75%` or Fertilizer Cost to `140%`, click **Compare Before vs After**, and point to live rank shifts and profit delta (`₹`).
9. **Step 7 & Krishi Mitra:** Show synchronized 30-day APMC price comparison on exact Top-3 crops + voice-first trilingual Krishi Mitra.
10. **Transparency Audit:** Visit `/model-card` (show GroupKFold climate CV, zero train-test leakage check, and data provenance table) and `/test-cases` (click **Run All 10 Scenarios -> 10/10 Pass**).

---

## 5. Farmer & KVK Pilot Validation Framework (Proposed Protocol)

- **Target Geography:** 2 contrasting Karnataka agro-climatic zones (e.g., Central Dry Zone — Chitradurga; Eastern Dry Zone — Kolar / Bengaluru Rural) with local Krishi Vigyan Kendras (KVKs).
- **Sample Design (Planned):** `N = 120` smallholder farms split into Control (`60` continuing practice / traditional dealer advice) vs. Treatment (`60` using AgroProfit AI pre-sowing + split fertilizer advisories) across 1 Kharif + 1 Rabi cycle.
- **Primary Evaluation Metrics (To Be Measured Post-Harvest):**
  1. **Agronomic Prediction Alignment:** Top-3 crop recommendation acceptance rate by KVK agronomists (`>= 80%` target).
  2. **Input Cost Efficiency:** Reduction in excess Nitrogen/Phosphorus bag spending vs. uncalibrated baseline (`₹/acre` saved).
  3. **Financial Accuracy:** Mean Absolute Percentage Error (MAPE) between pre-sowing estimated net margin and post-harvest farm-gate realized margin.
  4. **Usability (SUS Score):** Non-literate / Kannada-first completion time and Voice Krishi Mitra comprehension rate.
- **Critical Scientific Caveat:** The ML classifier accuracy (`~99%` on `Crop_recommendation.csv`) measures pattern separability on synthetic/curated benchmark NPK-climate tuples — **NOT** real-world farmer profit improvement. Economic impact can only be claimed after prospective randomized or matched KVK seasonal trials.

---

## 6. Tough Judge Q&A Preparation

1. **Q: Isn't 99% Random Forest accuracy on `Crop_recommendation.csv` artificially high due to cluster separation in that Kaggle dataset?**
   - **A:** Yes — we explicitly acknowledge that! Rather than hiding behind a single 99% split metric, `/model-card` runs an **exact duplicate & train/test overlap leakage audit** AND an **8-cluster KMeans spatial/climate `GroupKFold` CV** (`climate_group_kfold_accuracy_mean`), plus **zero-rule / single-feature / Logistic Regression baselines** so judges can see real generalization when unseen climate regimes are held out.
2. **Q: How are cultivation costs, yields, and loss probabilities grounded?**
   - **A:** Yields (`low / expected / high` qtl/ac) and baseline per-acre costs come from curated ICAR & Karnataka DES benchmarks in `data/crop_economics.csv`, split transparently into **7 cost heads** (`Land Prep`, `Seeds`, `Fertilizers/FYM`, `IPM`, `Irrigation/Energy`, `Labour/Harvest`, `Transport/Mandi`). Loss probability and P10/P90 bounds are clearly labeled as a **parametric Gaussian assumption** derived from 12-month APMC modal `volatility_std` and irrigation-conditioned yield variance — never disguised as Monte Carlo ground truth without multi-decade district yield panels.
3. **Q: Why combine ML probabilities with deterministic financial & agronomic constraints instead of an end-to-end neural network?**
   - **A:** Smallholder farmers cannot afford hallucinated or agro-climatically illegal recommendations (such as recommending Apple in Bengaluru heat or Tobacco by default, or exceeding their cash limit). Decoupling ML suitability from explicit domain guardrails and transparent `0.45 / 0.35 / 0.20` multi-objective weights guarantees zero unsafe recommendations and exact auditability per rule.
4. **Q: What happens if a farmer in a remote village loses 4G signal mid-flow?**
   - **A:** `static/sw.js` caches all static UI bundles and Tailwind styles cleanly, and `app.js` falls back gracefully to cached APMC 30-day baselines, cached weather priors, SoilGrids/Soil-Class ICAR baselines, and `buildClientRecommendationFallback()` with clear `"Cached / Offline"` indicators — never crashing into blank error screens.
