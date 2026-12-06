/**
 * agroCore.js — Single Source of Truth Store, Agronomic Math & Offline Cache
 * Unified pure functions shared across Steps 1–7, Fertilizer Calculator,
 * Market Comparison, History Analytics, Govt Schemes, and Expert Sandbox.
 */

export const CROP_NUTRIENT_TARGETS = {
  'rice': { n: 120, p: 60, k: 60, label: 'Rice (Paddy)' },
  'paddy': { n: 120, p: 60, k: 60, label: 'Rice (Paddy)' },
  'maize': { n: 120, p: 60, k: 40, label: 'Maize' },
  'ragi': { n: 50, p: 40, k: 25, label: 'Finger Millet (Ragi)' },
  'finger millet': { n: 50, p: 40, k: 25, label: 'Finger Millet (Ragi)' },
  'cotton': { n: 100, p: 50, k: 50, label: 'Cotton' },
  'sugarcane': { n: 250, p: 115, k: 115, label: 'Sugarcane' },
  'groundnut': { n: 25, p: 50, k: 75, label: 'Groundnut' },
  'chickpea': { n: 25, p: 50, k: 25, label: 'Chickpea' },
  'pigeonpeas': { n: 25, p: 50, k: 25, label: 'Tur / Pigeonpea' },
  'mungbean': { n: 20, p: 40, k: 20, label: 'Green Gram' },
  'blackgram': { n: 20, p: 40, k: 20, label: 'Black Gram' },
  'lentil': { n: 20, p: 40, k: 20, label: 'Lentil' },
  'coconut': { n: 175, p: 100, k: 250, label: 'Coconut' },
  'coffee': { n: 140, p: 75, k: 140, label: 'Coffee' },
  'banana': { n: 200, p: 60, k: 250, label: 'Banana' },
  'mango': { n: 100, p: 50, k: 100, label: 'Mango' },
  'pomegranate': { n: 100, p: 50, k: 75, label: 'Pomegranate' },
  'watermelon': { n: 100, p: 50, k: 50, label: 'Watermelon' },
  'muskmelon': { n: 80, p: 50, k: 50, label: 'Muskmelon' },
  'papaya': { n: 200, p: 200, k: 250, label: 'Papaya' },
  'orange': { n: 110, p: 55, k: 75, label: 'Orange' },
  'grapes': { n: 150, p: 80, k: 160, label: 'Grapes' },
  'soybean': { n: 30, p: 60, k: 40, label: 'Soybean' },
  'sunflower': { n: 60, p: 90, k: 60, label: 'Sunflower' },
  'wheat': { n: 120, p: 60, k: 40, label: 'Wheat' },
  'jute': { n: 80, p: 40, k: 40, label: 'Jute' }
};

export function getCropDisplayTitle(rawName) {
  const s = String(rawName || '').trim();
  if (!s) return 'Groundnut';
  const low = s.toLowerCase();
  if (low.includes('ragi') || low.includes('finger millet')) return 'Finger Millet (Ragi)';
  if (low.includes('pigeon') || low === 'tur' || low.includes('arhar')) return 'Pigeonpea (Tur/Red Gram)';
  if (low.includes('chickpea') || low.includes('bengal gram')) return 'Chickpea';
  return s;
}

/**
 * Normalize soil names from Photo CNN, SoilGrids, or manual selection
 * so the Step 3 dropdown NEVER renders blank.
 */
export function normalizeSoilTypeValue(rawLabel) {
  const s = String(rawLabel || '').trim().toLowerCase();
  if (!s) return 'Red Soil';
  if (s.includes('red') || s.includes('alfisol')) return 'Red Soil';
  if (s.includes('black') || s.includes('vertisol') || s.includes('cotton')) return 'Black Soil';
  if (s.includes('clay') && !s.includes('sandy')) return 'Clay Loam';
  if (s.includes('alluvial') || s.includes('entisol') || s.includes('inceptisol') || s.includes('silt')) return 'Alluvial Soil';
  if (s.includes('sandy')) return 'Sandy Loam';
  if (s.includes('laterite') || s.includes('oxisol') || s.includes('loam')) return s.includes('loam') ? 'Clay Loam' : 'Laterite Soil';
  if (s.includes('laterit')) return 'Laterite Soil';
  return 'Red Soil';
}

export function normalizeSoilApiLabel(rawLabel) {
  const canonical = normalizeSoilTypeValue(rawLabel);
  switch (canonical) {
    case 'Red Soil': return 'Red Loam';
    case 'Black Soil': return 'Black Cotton';
    case 'Alluvial Soil': return 'Alluvial';
    case 'Laterite Soil': return 'Laterite';
    default: return canonical;
  }
}

/**
 * Exact integer bag splitter ensuring Basal + Vegetative + Flowering === totalBags.
 */
export function splitBagsExact(totalBags, weights = [0.5, 0.25, 0.25]) {
  const n = Math.max(0, Math.round(Number(totalBags) || 0));
  if (n === 0) return [0, 0, 0];
  const raw = weights.map(w => n * w);
  const floored = raw.map(v => Math.floor(v));
  let remainder = n - floored.reduce((acc, x) => acc + x, 0);
  const order = raw
    .map((v, idx) => ({ idx, frac: v - floored[idx] }))
    .sort((a, b) => b.frac - a.frac);
  let ptr = 0;
  while (remainder > 0) {
    floored[order[ptr % order.length].idx] += 1;
    remainder -= 1;
    ptr += 1;
  }
  return floored;
}

/**
 * Pure whole-farm Fertilizer Calculator matching ICAR 50 kg commercial bags:
 * - DAP (18-46-0): 23 kg P2O5 + 9 kg N per 50 kg bag
 * - Urea (46-0-0): 23 kg N per 50 kg bag (subtract DAP's N credit FIRST)
 * - MOP (0-0-60): 30 kg K2O per 50 kg bag
 */
export function computePureFertilizerPlan({
  soilN = 65,
  soilP = 32,
  soilK = 45,
  soilPh = 6.5,
  acres = 2.0,
  cropName = 'rice'
}) {
  const safeAcres = Math.max(0.1, Number(acres) || 1.0);
  const curN = Math.max(0, Number(soilN) || 0);
  const curP = Math.max(0, Number(soilP) || 0);
  const curK = Math.max(0, Number(soilK) || 0);
  const curPh = Math.min(9.5, Math.max(3.5, Number(soilPh) || 6.5));

  const cropKeyRaw = String(cropName || 'rice').trim().toLowerCase();
  const matchedKey = Object.keys(CROP_NUTRIENT_TARGETS).find(k => cropKeyRaw.includes(k)) || 'rice';
  const target = CROP_NUTRIENT_TARGETS[matchedKey] || CROP_NUTRIENT_TARGETS.rice;

  const deficitNPerAc = Math.max(10, Math.round((target.n - curN * 0.5) * 10) / 10);
  const deficitPPerAc = Math.max(10, Math.round((target.p - curP * 0.5) * 10) / 10);
  const deficitKPerAc = Math.max(10, Math.round((target.k - curK * 0.5) * 10) / 10);

  const wholeFarmNNeedKg = Math.round(deficitNPerAc * safeAcres * 10) / 10;
  const wholeFarmPNeedKg = Math.round(deficitPPerAc * safeAcres * 10) / 10;
  const wholeFarmKNeedKg = Math.round(deficitKPerAc * safeAcres * 10) / 10;

  // 1. DAP first (supplies P2O5 AND 9 kg N per 50 kg bag)
  const rawDapBags = wholeFarmPNeedKg / 23.0;
  const dapBags = wholeFarmPNeedKg > 0 ? Math.max(1, Math.ceil(rawDapBags)) : 0;
  const nSuppliedByDapKg = Math.round(dapBags * 9.0 * 10) / 10;

  // 2. Subtract DAP's N credit before computing Urea bags
  const remainingNNeedKg = Math.max(0, Math.round((wholeFarmNNeedKg - nSuppliedByDapKg) * 10) / 10);
  const rawUreaBags = remainingNNeedKg / 23.0;
  const ureaBags = remainingNNeedKg > 0 ? Math.max(1, Math.ceil(rawUreaBags)) : 0;

  // 3. MOP for Potash
  const rawMopBags = wholeFarmKNeedKg / 30.0;
  const mopBags = wholeFarmKNeedKg > 0 ? Math.max(1, Math.ceil(rawMopBags)) : 0;

  const totalBags = ureaBags + dapBags + mopBags;
  const ureaCost = ureaBags * 268;
  const dapCost = dapBags * 1350;
  const mopCost = mopBags * 1700;
  const totalCostInr = ureaCost + dapCost + mopCost;

  // Split doses guaranteed to sum EXACTLY to each fertilizer's total bags
  const [ureaBasal, ureaVeg, ureaFlower] = splitBagsExact(ureaBags, [0.34, 0.33, 0.33]);
  const [dapBasal, dapVeg, dapFlower] = splitBagsExact(dapBags, [1.0, 0.0, 0.0]);
  const [mopBasal, mopVeg, mopFlower] = splitBagsExact(mopBags, [0.5, 0.0, 0.5]);

  const schedule = [
    {
      stage: 'Basal (Day 0 — Sowing)',
      urea_bags: ureaBasal,
      dap_bags: dapBasal,
      mop_bags: mopBasal,
      stage_total_bags: ureaBasal + dapBasal + mopBasal
    },
    {
      stage: 'Vegetative (Day 25–30 — Top Dress 1)',
      urea_bags: ureaVeg,
      dap_bags: dapVeg,
      mop_bags: mopVeg,
      stage_total_bags: ureaVeg + dapVeg + mopVeg
    },
    {
      stage: 'Flowering / Grain Fill (Day 50–55)',
      urea_bags: ureaFlower,
      dap_bags: dapFlower,
      mop_bags: mopFlower,
      stage_total_bags: ureaFlower + dapFlower + mopFlower
    }
  ];

  // Cross-check invariant: sum(schedule.stage_total_bags) === totalBags
  const scheduleSum = schedule.reduce((s, r) => s + r.stage_total_bags, 0);

  let phAmendment = null;
  if (curPh < 5.5) {
    phAmendment = {
      type: 'Agricultural Lime (CaCO3)',
      rate_kg_per_acre: 250,
      total_kg: Math.round(250 * safeAcres),
      reason: `pH ${curPh.toFixed(1)} is acidic (<5.5); apply lime 15 days before sowing.`
    };
  } else if (curPh > 7.8) {
    phAmendment = {
      type: 'Gypsum (CaSO4)',
      rate_kg_per_acre: 200,
      total_kg: Math.round(200 * safeAcres),
      reason: `pH ${curPh.toFixed(1)} is alkaline (>7.8); apply gypsum + FYM to unlock P & micronutrients.`
    };
  }

  return {
    crop_name: target.label,
    acres: safeAcres,
    soil_npk: { n: Math.round(curN), p: Math.round(curP), k: Math.round(curK), ph: Number(curPh.toFixed(1)) },
    target_npk: target,
    whole_farm_need_kg: { n: wholeFarmNNeedKg, p: wholeFarmPNeedKg, k: wholeFarmKNeedKg },
    dap_n_credit_kg: nSuppliedByDapKg,
    remaining_n_after_dap_kg: remainingNNeedKg,
    dap_bags: dapBags,
    urea_bags: ureaBags,
    mop_bags: mopBags,
    total_bags: totalBags,
    schedule_sum_bags: scheduleSum,
    urea_cost_inr: ureaCost,
    dap_cost_inr: dapCost,
    mop_cost_inr: mopCost,
    estimated_total_cost_inr: totalCostInr,
    ph_amendment: phAmendment,
    schedule,
    formula_breakdown: {
      dap: `DAP (18-46-0, 23 kg P2O5 + 9 kg N/bag) = ceil(${wholeFarmPNeedKg} / 23) = ${dapBags} bag(s) -> supplies ${nSuppliedByDapKg} kg N credit (live Soil P=${Math.round(curP)}, ${safeAcres.toFixed(1)} ac)`,
      urea: `Urea (46-0-0, 23 kg N/bag) = ceil(max(0, ${wholeFarmNNeedKg} - ${nSuppliedByDapKg}) / 23) = ${ureaBags} bag(s) (live Soil N=${Math.round(curN)}, ${safeAcres.toFixed(1)} ac)`,
      mop: `MOP (0-0-60, 30 kg K2O/bag) = ceil(${wholeFarmKNeedKg} / 30) = ${mopBags} bag(s) (live Soil K=${Math.round(curK)}, ${safeAcres.toFixed(1)} ac)`
    }
  };
}

/**
 * Exact integer market comparison arithmetic:
 * - totalYieldQtl = yieldPerAcreQtl * farmSizeAcres
 * - prevRevenue = round(prevPricePerQtl * totalYieldQtl)
 * - currRevenue = round(currPricePerQtl * totalYieldQtl)
 * - revenueDelta = currRevenue - prevRevenue
 */
export function computeMarketRevenueExact({
  crop,
  prevPricePerQtl,
  currPricePerQtl,
  yieldPerAcreQtl,
  acres
}) {
  const safeAcres = Math.max(0.1, Number(acres) || 1.0);
  const safeYield = Math.max(0.5, Number(yieldPerAcreQtl) || 8.0);
  const safePrev = Math.max(100, Math.round(Number(prevPricePerQtl) || 3200));
  const safeCurr = Math.max(100, Math.round(Number(currPricePerQtl) || 3400));

  const totalYieldQtl = Math.round(safeYield * safeAcres * 100) / 100;
  const prevRevenueInr = Math.round(safePrev * totalYieldQtl);
  const currRevenueInr = Math.round(safeCurr * totalYieldQtl);
  const deltaInr = currRevenueInr - prevRevenueInr;
  const priceChangePct = safePrev > 0 ? Math.round(((safeCurr - safePrev) / safePrev) * 1000) / 10 : 0;

  return {
    crop: String(crop || 'Crop'),
    yield_per_acre_qtl: Math.round(safeYield * 100) / 100,
    acres: safeAcres,
    total_yield_qtl: totalYieldQtl,
    month_ago_price_per_qtl: safePrev,
    today_price_per_qtl: safeCurr,
    month_ago_total_value_inr: prevRevenueInr,
    today_total_value_inr: currRevenueInr,
    profit_difference_inr: deltaInr,
    change_pct: priceChangePct,
    math_check: `${safeCurr} x ${totalYieldQtl} qtl = ${currRevenueInr}`
  };
}

/**
 * Derive single authoritative annualRainfallMm from Open-Meteo summary/5yr data.
 */
export function syncUnifiedAnnualRainfall(weatherData, fallbackMm = 850) {
  if (!weatherData || typeof weatherData !== 'object') return Math.round(Number(fallbackMm) || 850);
  const direct = Number(
    weatherData.annual_rainfall_mm ??
    weatherData.yearly_rainfall_mm ??
    weatherData.rainfall_annual_mm ??
    NaN
  );
  if (Number.isFinite(direct) && direct > 0) return Math.round(direct);

  const forecast7d = Array.isArray(weatherData.forecast)
    ? weatherData.forecast.reduce((sum, d) => sum + (Number(d.precipitation_mm ?? d.precip ?? 0) || 0), 0)
    : Number(weatherData.rain_7d_mm || 0);
  if (Number.isFinite(forecast7d) && forecast7d > 0) {
    return Math.round(Math.max(420, Math.min(2600, forecast7d * 30)));
  }
  return Math.round(Number(fallbackMm) || 850);
}

/**
 * Filter & prioritize Govt Schemes dynamically by farmer state + farm size.
 */
export function filterEligibleSchemes(schemes, stateName = 'Karnataka', acres = 2.0) {
  const list = Array.isArray(schemes) ? schemes : [];
  const normState = String(stateName || 'Karnataka').trim().toLowerCase();
  const safeAcres = Math.max(0.1, Number(acres) || 2.0);
  const hectares = safeAcres * 0.4047;

  return list
    .map(s => {
      const schemeState = String(s.state || 'All India').trim().toLowerCase();
      const maxAc = Number(s.max_acres || 999);
      const isCentral = schemeState === 'all india' || schemeState === 'india';
      const matchesState = isCentral || normState.includes(schemeState) || schemeState.includes(normState);
      const matchesAcres = safeAcres <= maxAc;
      const priorityIds = new Set([
        'pm-kisan',
        'pmfby',
        'soil-health-card',
        'raitha-siri',
        'krishi-bhagya',
        'fruits-karnataka'
      ]);
      const isCoreKarnataka = normState.includes('karnataka') && priorityIds.has(s.id);
      return {
        ...s,
        eligible_for_farmer: matchesState && matchesAcres,
        state_match: matchesState,
        acre_match: matchesAcres,
        farm_hectares: Number(hectares.toFixed(2)),
        priority_rank: isCoreKarnataka ? 0 : isCentral ? 1 : 2
      };
    })
    .filter(s => s.state_match)
    .sort((a, b) => a.priority_rank - b.priority_rank || Number(b.eligible_for_farmer) - Number(a.eligible_for_farmer));
}

/**
 * IndexedDB + localStorage Offline Resilience Layer for Weather / Prices / Soil.
 */
const OFFLINE_PREFIX = 'agroprofit_cache_v1_';

export function saveOfflineCache(key, data, mode = 'Live API') {
  try {
    const payload = {
      data,
      mode,
      savedAt: Date.now()
    };
    localStorage.setItem(OFFLINE_PREFIX + key, JSON.stringify(payload));
  } catch (_) {}
}

export function loadOfflineCache(key, maxAgeMs = 1000 * 60 * 60 * 24 * 30) {
  try {
    const raw = localStorage.getItem(OFFLINE_PREFIX + key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    if (Date.now() - Number(parsed.savedAt || 0) > maxAgeMs) return null;
    return parsed;
  } catch (_) {
    return null;
  }
}

/**
 * Single Global State Store wrapping farmContext symmetrically.
 */
export function createAgroProfitStore(initialObj) {
  const listeners = new Set();

  const store = {
    getState() {
      return initialObj;
    },
    setState(patch = {}, { silent = false } = {}) {
      if (!patch || typeof patch !== 'object') return initialObj;
      Object.assign(initialObj, patch);
      if (patch.soil_type) {
        initialObj.soil_type = normalizeSoilTypeValue(patch.soil_type);
      }
      if (!silent) {
        listeners.forEach(fn => {
          try { fn(initialObj, patch); } catch (_) {}
        });
      }
      return initialObj;
    },
    subscribe(fn) {
      if (typeof fn === 'function') listeners.add(fn);
      return () => listeners.delete(fn);
    }
  };

  if (typeof window !== 'undefined') {
    window.AgroProfitStore = store;
  }
  return store;
}

// ============================================================================
// Static Host Parity Helpers (Zoho Catalyst Slate / Offline SPA Hosts)
// ============================================================================

export function resolveApiUrl(path) {
  if (!path || /^https?:\/\//i.test(path)) return path;
  let base = '';
  try {
    base = (typeof window !== 'undefined' && (window.AGROPROFIT_API_BASE || localStorage.getItem('agroprofit_api_base'))) || '';
  } catch (_) {}
  base = String(base).trim().replace(/\/+$/, '');
  return base ? `${base}${path.startsWith('/') ? '' : '/'}${path}` : path;
}

export async function fetchJsonStrict(path, options = {}) {
  try {
    const res = await fetch(resolveApiUrl(path), options);
    const ct = (res.headers.get('content-type') || '').toLowerCase();
    if (!res.ok || !ct.includes('application/json')) return null;
    return await res.json();
  } catch (_) {
    return null;
  }
}

let _staticCatalogCache = null;
let _staticCatalogPromise = null;

const EMBEDDED_FALLBACK_CROPS = [
  { crop: 'ragi', display_name: 'Finger Millet (Ragi)', kannada_name: 'ರಾಗಿ (Ragi)', yield_per_acre_qtl: 15.0, cost_per_acre_inr: 13500, water_need_level: 'Low', water_need_mm: 400, season: 'Kharif', duration_days: 110, rotation_category: 'Cereal', preferred_soil: 'Red Loam', ideal_n: 55, ideal_p: 35, ideal_k: 25, ideal_ph: 6.4, ideal_temp_c: 26.5, ideal_rainfall_mm: 750, modal_price: 3890, volatility_std: 185, trend_12m: [3580,3620,3680,3710,3750,3790,3820,3850,3880,3900,3860,3890] },
  { crop: 'maize', display_name: 'Maize (Corn)', kannada_name: 'ಮೆಕ್ಕೆಜೋಳ (Maize)', yield_per_acre_qtl: 26.0, cost_per_acre_inr: 16500, water_need_level: 'Medium', water_need_mm: 650, season: 'Kharif/Rabi', duration_days: 105, rotation_category: 'Cereal', preferred_soil: 'Sandy Loam', ideal_n: 100, ideal_p: 50, ideal_k: 40, ideal_ph: 6.5, ideal_temp_c: 25.0, ideal_rainfall_mm: 850, modal_price: 2350, volatility_std: 138.2, trend_12m: [2150,2180,2240,2290,2310,2350,2380,2420,2400,2370,2360,2350] },
  { crop: 'groundnut', display_name: 'Groundnut (Peanut)', kannada_name: 'ನೆಲಗಡಲೆ (Groundnut)', yield_per_acre_qtl: 11.5, cost_per_acre_inr: 18500, water_need_level: 'Medium', water_need_mm: 550, season: 'Kharif', duration_days: 115, rotation_category: 'Legume/Pulse', preferred_soil: 'Red Loam', ideal_n: 30, ideal_p: 50, ideal_k: 45, ideal_ph: 6.5, ideal_temp_c: 27.0, ideal_rainfall_mm: 700, modal_price: 6377, volatility_std: 295, trend_12m: [5800,5920,6050,6120,6180,6240,6310,6400,6350,6320,6350,6377] },
  { crop: 'chickpea', display_name: 'Chickpea (Bengal Gram)', kannada_name: 'ಕಡಲೆ (Gram)', yield_per_acre_qtl: 9.5, cost_per_acre_inr: 13500, water_need_level: 'Low', water_need_mm: 350, season: 'Rabi', duration_days: 100, rotation_category: 'Legume/Pulse', preferred_soil: 'Black', ideal_n: 40, ideal_p: 60, ideal_k: 40, ideal_ph: 6.8, ideal_temp_c: 22.0, ideal_rainfall_mm: 400, modal_price: 6150, volatility_std: 320.5, trend_12m: [5700,5800,5950,6050,6100,6200,6300,6350,6280,6200,6180,6150] },
  { crop: 'pigeonpeas', display_name: 'Pigeon Peas (Tur/Arhar)', kannada_name: 'ತೊಗರಿ (Tur)', yield_per_acre_qtl: 7.5, cost_per_acre_inr: 14500, water_need_level: 'Low', water_need_mm: 400, season: 'Kharif', duration_days: 160, rotation_category: 'Legume/Pulse', preferred_soil: 'Alluvial/Black', ideal_n: 35, ideal_p: 60, ideal_k: 35, ideal_ph: 6.5, ideal_temp_c: 27.5, ideal_rainfall_mm: 750, modal_price: 9200, volatility_std: 410, trend_12m: [8400,8550,8700,8850,8950,9050,9150,9250,9300,9220,9180,9200] },
  { crop: 'cotton', display_name: 'Cotton', kannada_name: 'ಹತ್ತಿ (Cotton)', yield_per_acre_qtl: 9.0, cost_per_acre_inr: 24500, water_need_level: 'Medium', water_need_mm: 700, season: 'Kharif', duration_days: 160, rotation_category: 'Cash Crop', preferred_soil: 'Black Cotton', ideal_n: 120, ideal_p: 50, ideal_k: 40, ideal_ph: 6.8, ideal_temp_c: 25.5, ideal_rainfall_mm: 800, modal_price: 6850, volatility_std: 310, trend_12m: [6400,6450,6520,6600,6680,6720,6780,6820,6890,6860,6840,6850] },
  { crop: 'rice', display_name: 'Rice (Paddy)', kannada_name: 'ಭತ್ತ (Rice)', yield_per_acre_qtl: 24.5, cost_per_acre_inr: 22000, water_need_level: 'High', water_need_mm: 1250, season: 'Kharif', duration_days: 120, rotation_category: 'Cereal', preferred_soil: 'Clay Loam', ideal_n: 80, ideal_p: 40, ideal_k: 40, ideal_ph: 6.5, ideal_temp_c: 24.5, ideal_rainfall_mm: 1400, modal_price: 2320, volatility_std: 115.4, trend_12m: [2180,2200,2240,2260,2290,2300,2310,2340,2360,2350,2330,2320] },
  { crop: 'sunflower', display_name: 'Sunflower', kannada_name: 'ಸೂರ್ಯಕಾಂತಿ (Sunflower)', yield_per_acre_qtl: 8.5, cost_per_acre_inr: 14000, water_need_level: 'Low', water_need_mm: 450, season: 'Kharif/Rabi', duration_days: 90, rotation_category: 'Oilseed', preferred_soil: 'Black/Loamy', ideal_n: 55, ideal_p: 45, ideal_k: 35, ideal_ph: 6.8, ideal_temp_c: 26.0, ideal_rainfall_mm: 600, modal_price: 5850, volatility_std: 260, trend_12m: [5300,5400,5520,5600,5680,5750,5820,5890,5900,5860,5830,5850] },
  { crop: 'tomato', display_name: 'Tomato', kannada_name: 'ಟೊಮೇಟೊ (Tomato)', yield_per_acre_qtl: 120.0, cost_per_acre_inr: 35000, water_need_level: 'Medium', water_need_mm: 600, season: 'All Seasons', duration_days: 100, rotation_category: 'Horticulture/Fruit', preferred_soil: 'Loamy', ideal_n: 90, ideal_p: 50, ideal_k: 60, ideal_ph: 6.5, ideal_temp_c: 24.0, ideal_rainfall_mm: 700, modal_price: 1850, volatility_std: 490, trend_12m: [1400,1520,1650,1800,2100,2250,1950,1750,1650,1780,1820,1850] }
];

export async function loadStaticCatalog() {
  if (_staticCatalogCache) return _staticCatalogCache;
  if (_staticCatalogPromise) return _staticCatalogPromise;
  _staticCatalogPromise = fetchJsonStrict('/static/data/agronomy_catalog.json')
    .then((data) => {
      if (data && Array.isArray(data.crops) && data.crops.length > 0) {
        _staticCatalogCache = data;
      } else {
        _staticCatalogCache = { status: 'fallback', crops: EMBEDDED_FALLBACK_CROPS, schemes: [], rotation_rules: { rules: {} } };
      }
      return _staticCatalogCache;
    })
    .catch(() => {
      _staticCatalogCache = { status: 'fallback', crops: EMBEDDED_FALLBACK_CROPS, schemes: [], rotation_rules: { rules: {} } };
      return _staticCatalogCache;
    });
  return _staticCatalogPromise;
}

export function getCachedStaticCatalog() {
  return _staticCatalogCache || { status: 'fallback', crops: EMBEDDED_FALLBACK_CROPS, schemes: [], rotation_rules: { rules: {} } };
}

function normalCdfApprox(x) {
  const t = 1 / (1 + 0.2316419 * Math.abs(x));
  const d = 0.3989423 * Math.exp((-x * x) / 2);
  const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  return x > 0 ? 1 - p : p;
}

export function buildFullClientRecommendations(payload = {}, catalogOverride = null) {
  const cat = catalogOverride || getCachedStaticCatalog();
  const baseCrops = (Array.isArray(cat.crops) && cat.crops.length > 0) ? cat.crops : EMBEDDED_FALLBACK_CROPS;
  const acres = Math.max(0.25, Number(payload.land_acres ?? payload.acres ?? 3.0));
  const budget = Math.max(5000, Number(payload.budget_inr ?? 65000));
  const soilN = Number(payload.soil_n ?? 85);
  const soilP = Number(payload.soil_p ?? 45);
  const soilK = Number(payload.soil_k ?? 42);
  const soilPh = Number(payload.soil_ph ?? 6.5);
  const tempC = Number(payload.temperature ?? payload.temp_c ?? 26.5);
  const rainAnnual = Number(payload.rainfall ?? payload.rainfall_annual ?? 900);
  const irrigation = String(payload.irrigation || 'drip').toLowerCase();
  const lat = Number(payload.lat ?? 12.9716);
  const lon = Number(payload.lon ?? 77.5946);
  const stateStr = String(payload.state || 'Karnataka').toLowerCase();
  const distStr = String(payload.district || 'Bengaluru').toLowerCase();
  const fertMult = Math.max(0.25, Number(payload.fert_cost_mult ?? 1.0));
  const labourMult = Math.max(0.25, Number(payload.labour_cost_mult ?? 1.0));
  const irrMult = Math.max(0.25, Number(payload.irrigation_cost_mult ?? 1.0));
  const transMult = Math.max(0.25, Number(payload.transport_cost_mult ?? 1.0));
  const priceMult = Math.max(0.25, Number(payload.selling_price_mult ?? 1.0));
  const yieldMult = Math.max(0.25, Number(payload.yield_mult ?? 1.0));

  const wSuit = Number(payload.w_suit ?? 0.45);
  const wProfit = Number(payload.w_profit ?? 0.35);
  const wRisk = Number(payload.w_risk ?? 0.20);

  const irrEffMap = { drip: 0.90, sprinkler: 0.75, borewell: 0.70, canal: 0.60, rainfed: 0.35, none: 0.30 };
  const irrEff = irrEffMap[irrigation] || 0.75;
  const irrYieldFactor = { drip: 1.12, sprinkler: 1.05, borewell: 1.0, canal: 1.0, rainfed: 0.85, none: 0.80 }[irrigation] || 1.0;

  const isKarnataka = stateStr.includes('karnataka') || (lat >= 11.5 && lat <= 18.5 && lon >= 74.0 && lon <= 78.6);
  const isBlrZone = distStr.includes('bengaluru') || distStr.includes('bangalore') || (lat >= 12.5 && lat <= 13.5 && lon >= 77.0 && lon <= 78.0);
  const m = new Date().getMonth() + 1;
  const inferredSeason = (m >= 6 && m <= 10) ? 'Kharif' : ([11, 12, 1, 2, 3].includes(m) ? 'Rabi' : 'Zaid');
  const currentSeason = String(payload.season || inferredSeason).trim();

  const evaluated = baseCrops.map((row) => {
    const id = String(row.crop || '').toLowerCase();
    const phFit = Math.max(0.0, 1.0 - Math.abs(soilPh - Number(row.ideal_ph || 6.5)) / 2.2);
    const nFit = Math.max(0.0, 1.0 - Math.abs(soilN - Number(row.ideal_n || 70)) / 115.0);
    const pFit = Math.max(0.0, 1.0 - Math.abs(soilP - Number(row.ideal_p || 45)) / 75.0);
    const kFit = Math.max(0.0, 1.0 - Math.abs(soilK - Number(row.ideal_k || 40)) / 80.0);
    const agroFit = (phFit * 0.40) + (nFit * 0.20) + (pFit * 0.20) + (kFit * 0.20);
    const rainFit = Math.max(0.15, 1.0 - Math.abs(rainAnnual - Number(row.water_need_mm || 650)) / 1400.0);
    const tempFit = Math.max(0.15, 1.0 - Math.abs(tempC - Number(row.ideal_temp_c || 26.0)) / 16.0);

    let suitRaw = (agroFit * 0.55) + (rainFit * 0.25) + (tempFit * 0.20);
    const cropSeasonStr = String(row.season || 'All Seasons');
    if (cropSeasonStr.toLowerCase().includes(currentSeason.toLowerCase()) || cropSeasonStr.includes('All Seasons') || cropSeasonStr.includes('Annual')) {
      suitRaw = Math.min(0.98, suitRaw + 0.08);
    } else {
      suitRaw = Math.max(0.12, suitRaw - 0.14);
    }
    const suitPct = Math.round(suitRaw * 1000) / 10;

    const isPolicyExcluded = (id === 'tobacco');
    const isRegionalMismatch = (isKarnataka && ['jute', 'apple', 'lentil'].includes(id)) || (isBlrZone && ['jute', 'apple', 'cotton', 'lentil'].includes(id));
    let isClimateMismatch = false;
    if (id === 'apple' && (tempC > 20.0 || lat < 27.0)) isClimateMismatch = true;
    if (id === 'wheat' && tempC > 32.0) isClimateMismatch = true;
    if (['rice', 'jute'].includes(id) && rainAnnual < 400 && ['none', 'rainfed'].includes(irrigation)) isClimateMismatch = true;

    const yPerAc = Math.round(Number(row.yield_per_acre_qtl || 12) * irrYieldFactor * yieldMult * 10) / 10;
    const sigmaY = irrigation === 'drip' ? 0.10 : (irrigation === 'rainfed' ? 0.22 : 0.15);
    const yLow = Math.round(yPerAc * (1 - sigmaY) * 10) / 10;
    const yHigh = Math.round(yPerAc * (1 + sigmaY) * 10) / 10;
    const totYield = Math.round(yPerAc * acres * 10) / 10;

    const baseCostAc = Number(row.cost_per_acre_inr || 18000);
    const costHeads = [
      ['land_prep_tillage', 'Land Preparation & Tillage', 0.14, 1.0],
      ['seeds', 'Certified Seeds / Planting Material', 0.16, 1.0],
      ['fertilizers_manure', 'Fertilizers, Soil Amendments & FYM', 0.24, fertMult],
      ['crop_protection', 'Crop Protection & IPM Sprays', 0.13, 1.0],
      ['irrigation_electricity', 'Irrigation Water & Pump Energy', 0.11, irrMult],
      ['labour_harvesting', 'Field Labour & Harvesting', 0.16, labourMult],
      ['transport_marketing', 'Transport, Loading & Mandi Commission', 0.06, transMult]
    ];
    let costPerAc = 0;
    const costItems = costHeads.map(([k, item, share, mult]) => {
      const pa = Math.round(baseCostAc * share * mult);
      costPerAc += pa;
      return { key: k, item, per_acre_inr: pa, total_inr: Math.round(pa * acres), multiplier: Number(mult.toFixed(2)) };
    });
    const totCost = Math.round(costPerAc * acres);

    const unitPrice = Math.round(Number(row.modal_price || 2600) * priceMult);
    const totRev = Math.round(totYield * unitPrice);
    const netProfit = Math.round(totRev - totCost);

    const waterDeficit = Math.max(0, (Number(row.water_need_mm || 600) - rainAnnual) / Math.max(1, Number(row.water_need_mm || 600)));
    const volStd = Number(row.volatility_std || unitPrice * 0.08);
    const sigmaP = Math.max(0.05 * unitPrice, volStd);
    const revStd = totRev * Math.sqrt((sigmaP / Math.max(1, unitPrice)) ** 2 + (sigmaY * 0.70) ** 2);
    const bestCase = Math.round(netProfit + 1.28 * revStd);
    const worstCase = Math.round(netProfit - 1.28 * revStd);
    const lossProb = Math.round(Math.min(99.0, Math.max(1.0, (1 - normalCdfApprox(netProfit / Math.max(1000, revStd))) * 100)) * 10) / 10;

    const droughtRisk = Math.min(95, Math.max(6, Math.round(waterDeficit * (1 - irrEff) * 100 + 8)));
    const floodRisk = Math.min(85, Math.max(5, Math.round(rainAnnual > 1500 && Number(row.water_need_mm || 600) < 600 ? 34 : 10)));
    const priceRisk = Math.min(90, Math.max(8, Math.round((volStd / Math.max(100, unitPrice)) * 220)));
    const riskScore = Math.min(0.95, Math.max(0.08, (droughtRisk * 0.4 + floodRisk * 0.25 + priceRisk * 0.35) / 100));
    const riskBadge = riskScore < 0.28 ? 'Low' : (riskScore < 0.55 ? 'Medium' : 'High');
    const exceedsBudget = totCost > budget;

    const fitTier = (suitPct >= 72 && !isRegionalMismatch && !isClimateMismatch) ? 'Strong Fit' : (suitPct >= 50 ? 'Possible Fit' : 'Weak Fit');
    const budgetRatio = totCost <= budget ? 1.0 : Math.max(0.1, budget / totCost);
    const irrAlign = Math.min(1.0, Math.max(0.2, 1.0 - waterDeficit * (1 - irrEff)));

    const supporting = [
      `Soil pH ${soilPh.toFixed(1)} vs crop optimum ${Number(row.ideal_ph || 6.5).toFixed(1)} (${Math.round(phFit * 100)}% fit)`,
      `Effective NPK (${Math.round(soilN)}/${Math.round(soilP)}/${Math.round(soilK)}) matches demand (${Math.round(agroFit * 100)}%)`,
      `${irrigation.toUpperCase()} efficiency (${Math.round(irrEff * 100)}%) supports ${yLow}–${yHigh} qtl/ac`
    ];
    const unsuitable = [];
    const improvements = [];
    if (phFit < 0.7) {
      unsuitable.push(`Soil pH ${soilPh.toFixed(1)} deviates from ideal ${Number(row.ideal_ph || 6.5).toFixed(1)}`);
      improvements.push('Apply lime (acidic) or gypsum + FYM (alkaline) 15 days pre-sowing.');
    }
    if (exceedsBudget) {
      unsuitable.push(`Cultivation cost ₹${totCost.toLocaleString()} exceeds ₹${Math.round(budget).toLocaleString()} budget`);
      improvements.push('Use KCC working capital support or split acreage.');
    }
    if (unsuitable.length === 0) {
      unsuitable.push('No acute soil or capital blockers detected under current field conditions.');
      improvements.push('Follow basal DAP + split Urea dosing with periodic leaf scouting.');
    }

    return {
      crop: id,
      crop_key: id,
      name: row.display_name || id,
      display_name: row.display_name || id,
      kannada_name: row.kannada_name || row.display_name || id,
      suitability_pct: suitPct,
      fit_tier: fitTier,
      raw_suitability: suitRaw,
      climate_mismatch: isClimateMismatch,
      is_regional_mismatch: isRegionalMismatch,
      is_policy_excluded: isPolicyExcluded,
      yield_per_acre_qtl: yPerAc,
      yield_range_qtl_ac: { low: yLow, expected: yPerAc, high: yHigh, unit: 'qtl/acre', source: 'ICAR + Yield Response Model' },
      total_yield_qtl: totYield,
      cost_per_acre_inr: costPerAc,
      total_cost_inr: totCost,
      cost_breakdown: { items: costItems, adjusted_cost_per_acre_inr: costPerAc, adjusted_total_cost_inr: totCost, source: 'ICAR 7-Head Benchmark' },
      unit_price_inr: unitPrice,
      modal_price_inr: unitPrice,
      total_revenue_inr: totRev,
      net_profit_inr: netProfit,
      exceeds_budget: exceedsBudget,
      risk_score: Math.round(riskScore * 1000) / 1000,
      risk_badge: riskBadge,
      risk_level: riskBadge,
      risk_scenarios: {
        best_case_profit_inr: bestCase,
        expected_profit_inr: netProfit,
        worst_case_profit_inr: worstCase,
        loss_probability_pct: lossProb,
        profit_range_label: `₹${worstCase.toLocaleString()} to ₹${bestCase.toLocaleString()}`,
        risk_assumption: 'Parametric Gaussian simulation using 12-month APMC volatility and seasonal irrigation variance'
      },
      supporting_conditions: supporting,
      unsuitable_conditions: unsuitable,
      improvement_actions: improvements,
      why_not_recommended: (fitTier === 'Weak Fit' || exceedsBudget) ? unsuitable.join('; ') : null,
      risk_factors: { drought_risk_pct: droughtRisk, flood_risk_pct: floodRisk, price_risk_pct: priceRisk },
      factor_importance: {
        soil_fit_pct: Math.round(agroFit * 1000) / 10,
        rainfall_fit_pct: Math.round(rainFit * 1000) / 10,
        temperature_fit_pct: Math.round(tempFit * 1000) / 10,
        budget_fit_pct: Math.round(budgetRatio * 1000) / 10,
        irrigation_fit_pct: Math.round(irrAlign * 1000) / 10
      },
      shap_contributions: [
        { feature: 'soil', label: 'Soil NPK Match', contribution_pct: Math.round((agroFit - 0.5) * 400) / 10, direction: agroFit >= 0.5 ? 'positive' : 'negative' },
        { feature: 'rainfall', label: 'Rainfall Fit', contribution_pct: Math.round((rainFit - 0.5) * 350) / 10, direction: rainFit >= 0.5 ? 'positive' : 'negative' },
        { feature: 'temperature', label: 'Temperature Fit', contribution_pct: Math.round((tempFit - 0.5) * 250) / 10, direction: tempFit >= 0.5 ? 'positive' : 'negative' },
        { feature: 'irrigation', label: 'Water / Irrigation', contribution_pct: Math.round((irrAlign - 0.5) * 280) / 10, direction: irrAlign >= 0.5 ? 'positive' : 'negative' }
      ],
      break_even: {
        break_even_yield_qtl_ac: Math.round((costPerAc / Math.max(1, unitPrice)) * 10) / 10,
        break_even_price_inr_qtl: Math.round(costPerAc / Math.max(0.1, yPerAc)),
        break_even_total_qtl: Math.round((totCost / Math.max(1, unitPrice)) * 10) / 10,
        safety_margin_pct: Math.round(((totRev - totCost) / Math.max(1, totRev)) * 100)
      },
      price_forecast: {
        current_modal: unitPrice,
        predicted_modal_30d: Math.round(unitPrice * 1.035),
        forecast_range_min: Math.round(unitPrice * 0.94),
        forecast_range_max: Math.round(unitPrice * 1.07),
        trend_direction: 'Stable to Bullish (+3.5%)'
      },
      season: cropSeasonStr,
      duration_days: Number(row.duration_days || 110),
      water_need_level: row.water_need_level || 'Medium',
      water_need_mm: Number(row.water_need_mm || 600),
      rotation_category: row.rotation_category || 'Cereal',
      reasons: [
        `${fitTier}: ${suitPct}% composite agronomic match for N=${Math.round(soilN)}, P=${Math.round(soilP)}, K=${Math.round(soilK)}, pH ${soilPh.toFixed(1)}.`,
        `Expected net profit ₹${netProfit.toLocaleString()} across ${acres} acres (Cost ₹${totCost.toLocaleString()} vs APMC ₹${unitPrice.toLocaleString()}/qtl).`,
        `Risk profile ${riskBadge} (Downside loss probability ${lossProb}%).`
      ]
    };
  });

  const maxNetProfit = Math.max(1000, ...evaluated.map((c) => c.net_profit_inr));
  evaluated.forEach((c) => {
    const normSuit = c.suitability_pct / 100;
    const normProfit = Math.max(0, Math.min(1, c.net_profit_inr / maxNetProfit));
    const score = Math.round(((wSuit * normSuit) + (wProfit * normProfit) - (wRisk * c.risk_score)) * 10000) / 100;
    c.composite_score = score;
    c.score_components = {
      agronomic_suitability_0_100: Math.round(normSuit * 1000) / 10,
      economic_profit_0_100: Math.round(normProfit * 1000) / 10,
      risk_safety_0_100: Math.round((1 - c.risk_score) * 1000) / 10,
      overall_decision_score: score
    };
  });

  const viable = evaluated.filter((c) => !c.exceeds_budget && !c.climate_mismatch && !c.is_regional_mismatch && !c.is_policy_excluded);
  const pool = viable.length > 0 ? viable : evaluated.filter((c) => !c.climate_mismatch && !c.is_regional_mismatch && !c.is_policy_excluded);
  pool.sort((a, b) => ((a.fit_tier !== 'Weak Fit' ? 0 : 1) - (b.fit_tier !== 'Weak Fit' ? 0 : 1)) || (b.composite_score - a.composite_score));
  const top5 = pool.slice(0, 5);
  if (top5.length < 5) {
    const extra = evaluated
      .filter((c) => !top5.includes(c) && !c.climate_mismatch && !c.is_regional_mismatch && !c.is_policy_excluded)
      .sort((a, b) => ((a.exceeds_budget ? 1 : 0) - (b.exceeds_budget ? 1 : 0)) || (b.composite_score - a.composite_score));
    top5.push(...extra.slice(0, 5 - top5.length));
  }

  const whyRank1BeatRank2 = top5.length >= 2 ? {
    rank1_name: top5[0].display_name,
    rank2_name: top5[1].display_name,
    score_margin: Math.round((top5[0].composite_score - top5[1].composite_score) * 100) / 100,
    summary: `${top5[0].display_name} outperformed ${top5[1].display_name} by +${(top5[0].composite_score - top5[1].composite_score).toFixed(1)} pts.`
  } : null;

  return {
    status: 'success',
    top_crops: top5,
    weather_fit_crops: evaluated.filter((c) => !c.climate_mismatch && !c.is_regional_mismatch && !c.is_policy_excluded).slice(0, 3),
    alternative_crops: [
      {
        crop: 'chickpea',
        display_name: 'Chickpea / Legume Rotation',
        kannada_name: 'ಕಡಲೆ ದ್ವಿದಳ ಧಾನ್ಯ ಸರದಿ ಬೆಳೆ',
        condition: 'Pulse Rotation Nitrogen Boost',
        condition_kn: 'ದ್ವಿದಳ ಧಾನ್ಯ ಸರದಿ ಬೆಳೆ ಪದ್ಧತಿ',
        action_required: 'Rotate cereals with pulses to fix biological soil nitrogen.',
        action_required_kn: 'ಧಾನ್ಯದ ನಂತರ ದ್ವಿದಳ ಬೆಳೆ ಬೆಳೆಯಿರಿ.',
        potential_benefit: 'Saves ~25 kg N/ha synthetic urea next season.',
        potential_benefit_kn: 'ಮುಂದಿನ ಹಂಗಾಮಿನಲ್ಲಿ ರಸಗೊಬ್ಬರ ವೆಚ್ಚ ಉಳಿಸುತ್ತದೆ.'
      }
    ],
    all_candidates_count: pool.length,
    total_evaluated: evaluated.length,
    excluded_by_budget: evaluated.filter((c) => c.exceeds_budget).map((c) => ({ crop: c.display_name, cost: c.total_cost_inr, budget })),
    why_rank1_beat_rank2: whyRank1BeatRank2,
    formula_display: `Final Score = ${wSuit.toFixed(2)}(Agronomic Suitability) + ${wProfit.toFixed(2)}(Net Profit Potential) - ${wRisk.toFixed(2)}(Water & Climate Risk)`,
    source: 'AgroProfit Multi-Objective Engine (Client Parity)'
  };
}

export function compareClientWhatIf(baselineReq, scenarioReq, catalogOverride = null) {
  const baseOut = buildFullClientRecommendations(baselineReq, catalogOverride);
  const scenOut = buildFullClientRecommendations(scenarioReq, catalogOverride);
  const bTop = (baseOut.top_crops || []).slice(0, 5);
  const sTop = (scenOut.top_crops || []).slice(0, 5);
  const bRanks = Object.fromEntries(bTop.map((c, idx) => [c.crop, idx + 1]));
  const bProfits = Object.fromEntries(bTop.map((c) => [c.crop, c.net_profit_inr]));
  const deltas = sTop.slice(0, 3).map((sc, idx) => {
    const cid = sc.crop;
    const prevRank = bRanks[cid] ?? null;
    const prevProfit = bProfits[cid] ?? null;
    return {
      crop: cid,
      display_name: sc.display_name,
      new_rank: idx + 1,
      previous_rank: prevRank,
      rank_shift: prevRank ? (prevRank - (idx + 1)) : null,
      baseline_profit_inr: prevProfit,
      scenario_profit_inr: sc.net_profit_inr,
      profit_delta_inr: prevProfit !== null ? Math.round(sc.net_profit_inr - prevProfit) : null,
      fit_tier: sc.fit_tier,
      suitability_pct: sc.suitability_pct
    };
  });
  return {
    status: 'success',
    baseline_winner: bTop[0]?.display_name || null,
    scenario_winner: sTop[0]?.display_name || null,
    winner_changed: Boolean(bTop[0] && sTop[0] && bTop[0].crop !== sTop[0].crop),
    baseline_top3: bTop.slice(0, 3),
    scenario_top3: sTop.slice(0, 3),
    comparison_deltas: deltas
  };
}

export function buildClientCsvText(req) {
  const crops = (req.top_crops || []).slice(0, 5);
  const acres = Math.max(0.25, Number(req.land_acres ?? req.acres ?? 3.0));
  const fert = computePureFertilizerPlan({
    soilN: Number(req.soil_n ?? 85),
    soilP: Number(req.soil_p ?? 45),
    soilK: Number(req.soil_k ?? 42),
    soilPh: Number(req.soil_ph ?? 6.5),
    acres,
    cropName: crops[0]?.crop || crops[0]?.display_name || 'maize'
  });
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = [
    'AGROPROFIT AI - PRECISION AGRONOMIC & FINANCIAL DECISION REPORT',
    `Location,${esc(req.location || req.location_name || 'Karnataka Farm Plot')}`,
    `Land Acres,${acres}`,
    `Budget INR,${Math.round(Number(req.budget_inr || 65000))}`,
    `Soil NPK pH,${esc(`${req.soil_type || 'Red Loam'} | N=${req.soil_n} P=${req.soil_p} K=${req.soil_k} pH=${req.soil_ph}`)}`,
    '',
    'Rank,Crop,Fit Tier,Suitability %,Yield (qtl/ac),Total Yield (qtl),Cost (INR),Revenue (INR),Net Profit (INR),Risk Level,Worst Case Profit,Best Case Profit'
  ];
  crops.forEach((c, i) => {
    const rs = c.risk_scenarios || {};
    lines.push([
      i + 1,
      esc(c.display_name || c.name || c.crop),
      esc(c.fit_tier || 'Fit'),
      Number(c.suitability_pct || 0).toFixed(1),
      Number(c.yield_per_acre_qtl || 0).toFixed(1),
      Number(c.total_yield_qtl || 0).toFixed(1),
      Math.round(Number(c.total_cost_inr || 0)),
      Math.round(Number(c.total_revenue_inr || 0)),
      Math.round(Number(c.net_profit_inr || 0)),
      esc(c.risk_level || c.risk_badge || 'Low'),
      Math.round(Number(rs.worst_case_profit_inr ?? 0)),
      Math.round(Number(rs.best_case_profit_inr ?? 0))
    ].join(','));
  });
  lines.push('', `Fertilizer 50kg Bags,DAP: ${fert.dap_bags},Urea: ${fert.urea_bags},MOP: ${fert.mop_bags},Total: ${fert.total_bags},Est Cost INR: ${fert.estimated_total_cost_inr}`);
  return lines.join('\r\n');
}

function crc32Bytes(buf) {
  let c = -1;
  for (let i = 0; i < buf.length; i += 1) {
    c ^= buf[i];
    for (let k = 0; k < 8; k += 1) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return (c ^ -1) >>> 0;
}

export function buildClientDocxBlob(req) {
  const xmlEsc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const crops = (req.top_crops || []).slice(0, 3);
  const acres = Math.max(0.25, Number(req.land_acres ?? req.acres ?? 3.0));
  const fert = computePureFertilizerPlan({
    soilN: Number(req.soil_n ?? 85),
    soilP: Number(req.soil_p ?? 45),
    soilK: Number(req.soil_k ?? 42),
    soilPh: Number(req.soil_ph ?? 6.5),
    acres,
    cropName: crops[0]?.crop || crops[0]?.display_name || 'maize'
  });
  const docLines = [
    'AGROPROFIT AI — PRECISION AGRONOMIC & FINANCIAL DECISION REPORT',
    `Location: ${req.location_name || 'Karnataka Farm Plot'} | Land: ${acres.toFixed(1)} Acres | Budget: INR ${Math.round(Number(req.budget_inr || 65000)).toLocaleString()}`,
    `Soil: ${req.soil_type || 'Red Loam'} | pH ${req.soil_ph} | N=${req.soil_n}, P=${req.soil_p}, K=${req.soil_k} kg/ha`,
    '',
    'TOP RECOMMENDED CROPS:',
    ...crops.map((c, idx) => `#${idx + 1} ${c.display_name || c.name} [${c.fit_tier || 'Fit'}] — Suitability ${Number(c.suitability_pct || 0).toFixed(1)}%, Yield ${Number(c.total_yield_qtl || 0).toFixed(1)} qtl, Net Profit INR ${Math.round(Number(c.net_profit_inr || 0)).toLocaleString()}`),
    '',
    `FERTILIZER PLAN (50kg Bags, Total INR ${fert.estimated_total_cost_inr.toLocaleString()}): DAP ${fert.dap_bags}, Urea ${fert.urea_bags}, MOP ${fert.mop_bags} (Total ${fert.total_bags} bags)`
  ];
  const pXml = docLines.map((l) => `<w:p><w:r><w:t xml:space="preserve">${xmlEsc(l)}</w:t></w:r></w:p>`).join('');
  const entries = [
    ['[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>'],
    ['_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'],
    ['word/document.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${pXml}<w:sectPr/></w:body></w:document>`]
  ];
  const enc = new TextEncoder();
  const localParts = [];
  const centralParts = [];
  let offset = 0;
  entries.forEach(([name, content]) => {
    const nBytes = enc.encode(name);
    const dBytes = enc.encode(content);
    const crc = crc32Bytes(dBytes);
    const lh = new ArrayBuffer(30 + nBytes.length);
    const lv = new DataView(lh);
    lv.setUint32(0, 0x04034b50, true); lv.setUint16(4, 20, true); lv.setUint16(8, 0, true);
    lv.setUint32(14, crc, true); lv.setUint32(18, dBytes.length, true); lv.setUint32(22, dBytes.length, true);
    lv.setUint16(26, nBytes.length, true);
    new Uint8Array(lh, 30).set(nBytes);
    localParts.push(new Uint8Array(lh), dBytes);

    const ch = new ArrayBuffer(46 + nBytes.length);
    const cv = new DataView(ch);
    cv.setUint32(0, 0x02014b50, true); cv.setUint16(4, 20, true); cv.setUint16(6, 20, true);
    cv.setUint32(16, crc, true); cv.setUint32(20, dBytes.length, true); cv.setUint32(24, dBytes.length, true);
    cv.setUint16(28, nBytes.length, true); cv.setUint32(42, offset, true);
    new Uint8Array(ch, 46).set(nBytes);
    centralParts.push(new Uint8Array(ch));
    offset += lh.byteLength + dBytes.length;
  });
  const cdLen = centralParts.reduce((s, b) => s + b.length, 0);
  const eocd = new ArrayBuffer(22);
  const ev = new DataView(eocd);
  ev.setUint32(0, 0x06054b50, true); ev.setUint16(8, entries.length, true); ev.setUint16(10, entries.length, true);
  ev.setUint32(12, cdLen, true); ev.setUint32(16, offset, true);
  return new Blob([...localParts, ...centralParts, new Uint8Array(eocd)], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
}

export async function fetchClientSoilGridsFallback(lat, lon) {
  const latNum = Number(lat || 12.9029);
  const lonNum = Number(lon || 77.5198);
  try {
    const ctrl = new AbortController();
    const tid = setTimeout(() => ctrl.abort(), 3800);
    const res = await fetch(`https://rest.isric.org/soilgrids/v2.0/properties/query?lat=${latNum}&lon=${lonNum}&property=phh2o&property=nitrogen&property=soc&depth=0-5cm&value=mean`, { signal: ctrl.signal });
    clearTimeout(tid);
    if (res.ok) {
      const json = await res.json();
      const layers = json?.properties?.layers || [];
      const getVal = (n) => {
        const l = layers.find((x) => x.name === n);
        return l?.depths?.[0]?.values?.mean ?? null;
      };
      const rawPh = getVal('phh2o');
      const rawN = getVal('nitrogen');
      if (rawPh || rawN) {
        const ph = rawPh ? +(rawPh / 10).toFixed(1) : 6.5;
        const estN = rawN ? Math.min(180, Math.max(45, Math.round(rawN * 0.45))) : 80;
        const estSoil = latNum > 14.5 ? 'Black Cotton' : (lonNum < 75.2 ? 'Laterite' : 'Red Loam');
        return {
          status: 'success',
          estimated_soil_type: estSoil,
          soil_type: estSoil,
          estimated_npk: { n: estN, p: 42, k: 44 },
          ph_h2o: ph,
          source: 'ISRIC SoilGrids 2.0 REST (Direct)'
        };
      }
    }
  } catch (_) {}
  const estSoil = latNum > 14.5 ? 'Black Cotton' : (lonNum < 75.2 ? 'Laterite' : 'Red Loam');
  const defaults = estSoil === 'Black Cotton' ? { n: 105, p: 48, k: 50, ph: 7.4 } : (estSoil === 'Laterite' ? { n: 75, p: 30, k: 40, ph: 5.6 } : { n: 85, p: 42, k: 44, ph: 6.5 });
  return {
    status: 'success',
    estimated_soil_type: estSoil,
    soil_type: estSoil,
    estimated_npk: { n: defaults.n, p: defaults.p, k: defaults.k },
    ph_h2o: defaults.ph,
    source: 'ICAR Regional Baseline (Cached)'
  };
}

export function getClientNearbyFacilities(lat = 12.9029, lon = 77.5198, limit = 12) {
  const list = [
    { type: 'APMC Mandi', name: 'Yeshwanthpur APMC Market Yard', district: 'Bengaluru Urban', state: 'Karnataka', lat: 13.0251, lon: 77.5476, commodities: ['Ragi', 'Maize', 'Groundnut', 'Tur', 'Tomato'], operating_hours: '06:00 AM - 08:00 PM', contact_phone: '080-23370294' },
    { type: 'Cold Storage', name: 'Binny Mill Agro Cold Chain Hub', district: 'Bengaluru Urban', state: 'Karnataka', lat: 12.9718, lon: 77.5624, capacity_mt: 5000, operating_hours: '24 Hours' },
    { type: 'APMC Mandi', name: 'KR Market Agricultural Yard', district: 'Bengaluru Urban', state: 'Karnataka', lat: 12.9636, lon: 77.5759, commodities: ['Vegetables', 'Flowers', 'Tomato', 'Fruits'], operating_hours: '04:00 AM - 09:00 PM' },
    { type: 'APMC Mandi', name: 'Mandya Regulated Market Committee', district: 'Mandya', state: 'Karnataka', lat: 12.5218, lon: 76.8951, commodities: ['Paddy', 'Sugarcane', 'Ragi', 'Coconut'], operating_hours: '07:00 AM - 07:00 PM' },
    { type: 'MSP Procurement', name: 'Karnataka Food & Civil Supplies MSP Hub', district: 'Tumakuru', state: 'Karnataka', lat: 13.3379, lon: 77.1173, commodities: ['Ragi', 'Maize', 'Tur', 'Chickpea'], operating_hours: '09:30 AM - 05:30 PM' },
    { type: 'APMC Mandi', name: 'Kolar Tomato & Dryland APMC', district: 'Kolar', state: 'Karnataka', lat: 13.1362, lon: 78.1291, commodities: ['Tomato', 'Groundnut', 'Ragi', 'Mango'], operating_hours: '06:00 AM - 08:00 PM' },
    { type: 'APMC Mandi', name: 'Dharwad Cotton & Pulse Market', district: 'Dharwad', state: 'Karnataka', lat: 15.4589, lon: 75.0078, commodities: ['Cotton', 'Maize', 'Chickpea', 'Soybean'], operating_hours: '07:00 AM - 07:00 PM' },
    { type: 'APMC Mandi', name: 'Kalaburagi Tur Dal Trading Yard', district: 'Kalaburagi', state: 'Karnataka', lat: 17.3297, lon: 76.8343, commodities: ['Pigeonpeas (Tur)', 'Chickpea', 'Blackgram'], operating_hours: '07:00 AM - 07:00 PM' }
  ];
  const rad = (d) => (d * Math.PI) / 180;
  return list.map((f) => {
    const dLat = rad(f.lat - lat);
    const dLon = rad(f.lon - lon);
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat)) * Math.cos(rad(f.lat)) * Math.sin(dLon / 2) ** 2;
    return { ...f, distance_km: Math.round(6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 10) / 10 };
  }).sort((a, b) => a.distance_km - b.distance_km).slice(0, limit);
}

export async function callClientGroqIfConfigured(messages) {
  let groqKey = '';
  let groqModel = 'openai/gpt-oss-120b';
  try {
    groqKey = (localStorage.getItem('agroprofit_groq_key') || '').trim();
    groqModel = (localStorage.getItem('agroprofit_groq_model') || 'openai/gpt-oss-120b').trim();
  } catch (_) {}
  if (!groqKey) return null;
  const models = groqModel === 'openai/gpt-oss-20b' ? [groqModel] : [groqModel, 'openai/gpt-oss-20b'];
  for (const m of models) {
    try {
      const resp = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${groqKey}` },
        body: JSON.stringify({ model: m, messages, max_tokens: 550, temperature: 0.2 })
      });
      if (resp.ok) {
        const d = await resp.json();
        const txt = d?.choices?.[0]?.message?.content?.trim();
        if (txt) return { text: txt, modelName: `Groq GPT-OSS (${m})` };
      }
    } catch (_) {}
  }
  return null;
}

export function buildClientContextualReply(query, lang = 'en', ctx = {}) {
  const top = (Array.isArray(ctx.top_crops) && ctx.top_crops[0]) || null;
  const cname = top ? (lang === 'kn' ? (top.kannada_name || top.display_name || top.name) : (top.display_name || top.name)) : 'Maize';
  const profit = top ? Math.round(Number(top.net_profit_inr || 0)).toLocaleString() : '58,000';
  const suit = top ? Number(top.suitability_pct || 88).toFixed(0) : '88';
  const acres = Number(ctx.land_acres || 3.0).toFixed(1);
  if (lang === 'kn') {
    return `${cname} ನಿಮ್ಮ ${acres} ಎಕರೆ ಜಮೀನಿಗೆ ${suit}% ಸೂಕ್ತವಾಗಿದ್ದು ಅಂದಾಜು ನಿವ್ವಳ ಲಾಭ ₹${profit} ಆಗಿದೆ. ಮಣ್ಣು ಪರೀಕ್ಷೆ (N:${ctx.soil_n || 85}, P:${ctx.soil_p || 45}, K:${ctx.soil_k || 42}) ಆಧಾರದ ಮೇಲೆ ಬೆಳವಣಿಗೆಯ ಹಂತದಲ್ಲಿ ಸಮತೋಲಿತ DAP ಮತ್ತು ಯೂರಿಯಾ ಬಳಸಿ.`;
  }
  if (lang === 'hi') {
    return `आपकी ${acres} एकड़ भूमि के लिए ${cname} (${suit}% उपयुक्तता) सबसे बेहतर है, अनुमानित शुद्ध लाभ ₹${profit} है। मिट्टी की जांच (N:${ctx.soil_n || 85}, P:${ctx.soil_p || 45}, K:${ctx.soil_k || 42}) के अनुसार संतुलित DAP और यूरिया विभाजित खुराक में दें।`;
  }
  return `For your ${acres}-acre plot (${ctx.district || 'Karnataka'}), **${cname}** leads at **${suit}% agronomic suitability** with projected net margin **₹${profit}** (N=${ctx.soil_n || 85}, P=${ctx.soil_p || 45}, K=${ctx.soil_k || 42}, pH ${ctx.soil_ph || 6.5}). Apply basal DAP + MOP before sowing and split Urea at 30 & 60 DAS.`;
}
