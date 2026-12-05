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
