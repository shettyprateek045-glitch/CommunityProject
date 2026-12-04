export type SupportedCropId =
  | 'rice'
  | 'wheat'
  | 'maize'
  | 'cotton'
  | 'sugarcane'
  | 'ragi'
  | 'chickpea'
  | 'groundnut'
  | 'banana'
  | 'tomato';
export type FitLabel = 'Strong fit' | 'Possible fit' | 'Weak fit';
export type ReasonTone = 'green' | 'yellow' | 'red';

export interface FieldInputs {
  locationName: string | null;
  lat: number | null;
  lon: number | null;
  soilType: string | null;
  soilFromPhoto: boolean;
  rainfallMm: number | null;
  temperatureC: number | null;
  season: string | null;
  farmSizeAcres: number | null;
  waterAvailability: string | null;
  previousCrop: string | null;
}

export interface CropReason {
  tone: ReasonTone;
  text: string;
}

export interface RankedCropResult {
  id: SupportedCropId;
  name: string;
  score: number; // 0..1
  fitLabel: FitLabel;
  reasons: CropReason[]; // 4 concise reasons grounded in farmer's real inputs
  lastCropNote: string | null;
  fromBackend: boolean;
}

export interface TestScenario {
  id: string;
  label: string;
  inputs: FieldInputs;
  expectedTop: SupportedCropId;
}

interface CropAgronomySpec {
  id: SupportedCropId;
  name: string;
  family: 'cereal' | 'fiber' | 'cash_grass' | 'legume';
  rainIdeal: [number, number];
  rainFalloff: number;
  tempIdeal: [number, number];
  tempFalloff: number;
  soilScores: Record<string, number>;
  seasonScores: Record<string, number>;
}

const CROP_SPECS: CropAgronomySpec[] = [
  {
    id: 'rice',
    name: 'Rice',
    family: 'cereal',
    rainIdeal: [1100, 2200],
    rainFalloff: 700,
    tempIdeal: [22, 34],
    tempFalloff: 10,
    soilScores: { alluvial: 1.0, clay: 0.9, black: 0.65, red: 0.55, laterite: 0.5, sandy: 0.25 },
    seasonScores: { kharif: 1.0, rabi: 0.45, zaid: 0.4 },
  },
  {
    id: 'cotton',
    name: 'Cotton',
    family: 'fiber',
    rainIdeal: [650, 1050],
    rainFalloff: 500,
    tempIdeal: [25, 36],
    tempFalloff: 10,
    soilScores: { black: 1.0, alluvial: 0.75, clay: 0.7, red: 0.6, laterite: 0.35, sandy: 0.35 },
    seasonScores: { kharif: 1.0, rabi: 0.35, zaid: 0.45 },
  },
  {
    id: 'wheat',
    name: 'Wheat',
    family: 'cereal',
    rainIdeal: [450, 800],
    rainFalloff: 450,
    tempIdeal: [12, 22],
    tempFalloff: 10,
    soilScores: { alluvial: 1.0, clay: 0.95, black: 0.75, red: 0.6, sandy: 0.4, laterite: 0.35 },
    seasonScores: { rabi: 1.0, kharif: 0.2, zaid: 0.25 },
  },
  {
    id: 'maize',
    name: 'Maize',
    family: 'cereal',
    rainIdeal: [600, 1100],
    rainFalloff: 550,
    tempIdeal: [18, 29],
    tempFalloff: 10,
    soilScores: { red: 1.0, alluvial: 0.85, clay: 0.85, black: 0.75, sandy: 0.65, laterite: 0.55 },
    seasonScores: { kharif: 1.0, rabi: 0.75, zaid: 0.7 },
  },
  {
    id: 'sugarcane',
    name: 'Sugarcane',
    family: 'cash_grass',
    rainIdeal: [1100, 1800],
    rainFalloff: 750,
    tempIdeal: [22, 34],
    tempFalloff: 10,
    soilScores: { alluvial: 0.9, clay: 0.88, black: 0.8, red: 0.7, laterite: 0.5, sandy: 0.3 },
    seasonScores: { kharif: 0.85, rabi: 0.65, zaid: 0.6 },
  },
  {
    id: 'ragi',
    name: 'Finger Millet (Ragi)',
    family: 'cereal',
    rainIdeal: [500, 950],
    rainFalloff: 500,
    tempIdeal: [20, 32],
    tempFalloff: 10,
    soilScores: { red: 1.0, laterite: 0.85, alluvial: 0.8, sandy: 0.75, clay: 0.7, black: 0.55 },
    seasonScores: { kharif: 1.0, rabi: 0.7, zaid: 0.6 },
  },
  {
    id: 'chickpea',
    name: 'Chickpea (Gram)',
    family: 'legume' as unknown as 'cereal',
    rainIdeal: [350, 700],
    rainFalloff: 450,
    tempIdeal: [15, 28],
    tempFalloff: 10,
    soilScores: { black: 0.95, alluvial: 0.9, clay: 0.85, red: 0.75, sandy: 0.55, laterite: 0.4 },
    seasonScores: { rabi: 1.0, kharif: 0.45, zaid: 0.35 },
  },
  {
    id: 'groundnut',
    name: 'Groundnut (Peanut)',
    family: 'legume' as unknown as 'cereal',
    rainIdeal: [500, 900],
    rainFalloff: 450,
    tempIdeal: [22, 33],
    tempFalloff: 9,
    soilScores: { red: 1.0, sandy: 0.95, alluvial: 0.85, laterite: 0.65, black: 0.6, clay: 0.55 },
    seasonScores: { kharif: 1.0, rabi: 0.7, zaid: 0.8 },
  },
  {
    id: 'banana',
    name: 'Banana',
    family: 'cash_grass',
    rainIdeal: [1100, 1900],
    rainFalloff: 700,
    tempIdeal: [22, 34],
    tempFalloff: 9,
    soilScores: { alluvial: 1.0, clay: 0.9, red: 0.8, black: 0.7, laterite: 0.65, sandy: 0.4 },
    seasonScores: { kharif: 0.95, rabi: 0.85, zaid: 0.75 },
  },
  {
    id: 'tomato',
    name: 'Tomato',
    family: 'cash_grass',
    rainIdeal: [550, 950],
    rainFalloff: 500,
    tempIdeal: [18, 29],
    tempFalloff: 9,
    soilScores: { red: 0.98, alluvial: 0.92, sandy: 0.82, clay: 0.75, black: 0.68, laterite: 0.6 },
    seasonScores: { kharif: 0.9, rabi: 0.95, zaid: 0.75 },
  },
];

export const DEV_TEST_SCENARIOS: TestScenario[] = [
  {
    id: 'scenario-a',
    label: 'A. Wet delta field (Alluvial · Kharif · 1500 mm · 28°C)',
    expectedTop: 'rice',
    inputs: {
      locationName: 'Cauvery Delta Plot, Mandya, Karnataka',
      lat: 12.5218,
      lon: 76.8951,
      soilType: 'Alluvial Soil',
      soilFromPhoto: true,
      rainfallMm: 1500,
      temperatureC: 28,
      season: 'Kharif',
      farmSizeAcres: 3.0,
      waterAvailability: 'canal',
      previousCrop: 'Wheat',
    },
  },
  {
    id: 'scenario-b',
    label: 'B. Cotton belt (Black · Kharif · 850 mm · 31°C)',
    expectedTop: 'cotton',
    inputs: {
      locationName: 'Black Cotton Belt, Dharwad, Karnataka',
      lat: 15.4589,
      lon: 75.0078,
      soilType: 'Black Soil',
      soilFromPhoto: true,
      rainfallMm: 850,
      temperatureC: 31,
      season: 'Kharif',
      farmSizeAcres: 4.0,
      waterAvailability: 'borewell',
      previousCrop: 'Maize',
    },
  },
  {
    id: 'scenario-c',
    label: 'C. Winter field (Alluvial · Rabi · 600 mm · 17°C)',
    expectedTop: 'wheat',
    inputs: {
      locationName: 'Northern Alluvial Tract, Belagavi, Karnataka',
      lat: 15.8497,
      lon: 74.4977,
      soilType: 'Alluvial Soil',
      soilFromPhoto: true,
      rainfallMm: 600,
      temperatureC: 17,
      season: 'Rabi',
      farmSizeAcres: 2.5,
      waterAvailability: 'sprinkler',
      previousCrop: 'Rice',
    },
  },
  {
    id: 'scenario-d',
    label: 'D. Red soil farm (Red · Kharif · 900 mm · 25°C)',
    expectedTop: 'maize',
    inputs: {
      locationName: 'Channasandra, Bangalore South, Karnataka',
      lat: 12.9029,
      lon: 77.5198,
      soilType: 'Red Soil',
      soilFromPhoto: true,
      rainfallMm: 900,
      temperatureC: 25,
      season: 'Kharif',
      farmSizeAcres: 2.0,
      waterAvailability: 'drip',
      previousCrop: 'Cotton',
    },
  },
];

export function normalizeSoilKey(soilType: string | null): 'alluvial' | 'black' | 'red' | 'clay' | 'sandy' | 'laterite' {
  const s = (soilType || '').toLowerCase();
  if (s.includes('black')) return 'black';
  if (s.includes('alluvial')) return 'alluvial';
  if (s.includes('red')) return 'red';
  if (s.includes('sandy')) return 'sandy';
  if (s.includes('laterite')) return 'laterite';
  return 'clay';
}

export function getSoilPalette(soilType: string | null): { topsoil: string; subsoil: string; rock: string } {
  const key = normalizeSoilKey(soilType);
  if (key === 'black') return { topsoil: '#27201c', subsoil: '#3f3229', rock: '#334155' };
  if (key === 'red') return { topsoil: '#8c3b28', subsoil: '#5c2d1d', rock: '#374151' };
  if (key === 'alluvial') return { topsoil: '#9b7752', subsoil: '#634832', rock: '#3b4252' };
  if (key === 'sandy') return { topsoil: '#c4a472', subsoil: '#8a6d46', rock: '#475569' };
  if (key === 'laterite') return { topsoil: '#9a3412', subsoil: '#622713', rock: '#334155' };
  return { topsoil: '#6d4e37', subsoil: '#493424', rock: '#334155' };
}

function linearRangeScore(value: number, [minIdeal, maxIdeal]: [number, number], falloff: number): number {
  if (value >= minIdeal && value <= maxIdeal) return 1.0;
  const dist = value < minIdeal ? minIdeal - value : value - maxIdeal;
  return Math.max(0, 1 - dist / falloff);
}

function toneFromScore(score: number): ReasonTone {
  if (score >= 0.75) return 'green';
  if (score >= 0.45) return 'yellow';
  return 'red';
}

export function fitLabelForScore(score: number): FitLabel {
  if (score >= 0.75) return 'Strong fit';
  if (score >= 0.5) return 'Possible fit';
  return 'Weak fit';
}

export function mapBackendCropId(rawName: string): SupportedCropId | null {
  const n = (rawName || '').toLowerCase();
  if (n.includes('rice') || n.includes('paddy')) return 'rice';
  if (n.includes('wheat')) return 'wheat';
  if (n.includes('maize') || n.includes('corn')) return 'maize';
  if (n.includes('cotton')) return 'cotton';
  if (n.includes('sugarcane')) return 'sugarcane';
  if (n.includes('ragi') || n.includes('millet') || n.includes('jowar') || n.includes('bajra')) return 'ragi';
  if (n.includes('chickpea') || n.includes('gram') || n.includes('lentil') || n.includes('pigeon') || n.includes('mung') || n.includes('bean')) return 'chickpea';
  if (n.includes('groundnut') || n.includes('peanut') || n.includes('soy') || n.includes('sunflower')) return 'groundnut';
  if (n.includes('banana') || n.includes('papaya') || n.includes('coconut')) return 'banana';
  if (n.includes('tomato') || n.includes('chilli') || n.includes('potato')) return 'tomato';
  return null;
}

function buildLastCropNote(previousCrop: string | null, crop: CropAgronomySpec): string | null {
  const prev = (previousCrop || '').trim();
  if (!prev || prev.toLowerCase() === 'none') return null;

  const prevLow = prev.toLowerCase();
  if (prevLow.includes(crop.id)) {
    return `${prev} was grown last season, so planting the same crop again raises soil fatigue and pest carryover risk.`;
  }

  const prevFamily =
    prevLow.includes('rice') || prevLow.includes('wheat') || prevLow.includes('maize') || prevLow.includes('ragi')
      ? 'cereal'
      : prevLow.includes('cotton')
        ? 'fiber'
        : prevLow.includes('gram') || prevLow.includes('soy') || prevLow.includes('mung') || prevLow.includes('pulse')
          ? 'legume'
          : 'other';

  if (prevFamily === 'legume' && crop.family === 'cereal') {
    return `${prev} was grown last season, which naturally enriches nitrogen for ${crop.name}.`;
  }
  if (prevFamily !== crop.family) {
    return `${prev} was grown last season, so a different crop type helps rotation.`;
  }
  return `${prev} was grown last season; rotate with a pulse afterward to maintain nitrogen balance.`;
}

function scoreSingleCrop(spec: CropAgronomySpec, inputs: FieldInputs): RankedCropResult {
  const hasSoil = Boolean(inputs.soilType && inputs.soilType.trim());
  const soilKey = hasSoil ? normalizeSoilKey(inputs.soilType) : null;
  const soilScore = soilKey ? (spec.soilScores[soilKey] ?? 0.6) : 0.5;

  const hasRain = typeof inputs.rainfallMm === 'number' && !Number.isNaN(inputs.rainfallMm);
  const rainScore = hasRain ? linearRangeScore(inputs.rainfallMm as number, spec.rainIdeal, spec.rainFalloff) : 0.5;

  const hasTemp = typeof inputs.temperatureC === 'number' && !Number.isNaN(inputs.temperatureC);
  const tempScore = hasTemp ? linearRangeScore(inputs.temperatureC as number, spec.tempIdeal, spec.tempFalloff) : 0.5;

  const seasonRaw = (inputs.season || '').trim();
  const seasonKey = seasonRaw.toLowerCase();
  const seasonScore = seasonKey ? (spec.seasonScores[seasonKey] ?? 0.6) : 0.5;

  const score = Math.max(0, Math.min(1, 0.35 * soilScore + 0.25 * rainScore + 0.20 * tempScore + 0.20 * seasonScore));

  const shortSoil = hasSoil ? (inputs.soilType as string).replace(/ soil/i, '') + ' soil' : 'Soil type not added yet';
  const soilReason: CropReason = !hasSoil
    ? { tone: 'yellow', text: 'Soil type not yet entered in Step 3' }
    : {
        tone: toneFromScore(soilScore),
        text:
          soilScore >= 0.75
            ? `${shortSoil} suits ${spec.name} well`
            : soilScore >= 0.45
              ? `${shortSoil} is workable for ${spec.name} with soil care`
              : `${shortSoil} is less ideal for ${spec.name}`,
      };

  const rainReason: CropReason = !hasRain
    ? { tone: 'yellow', text: 'Rainfall data not yet loaded from Step 2' }
    : {
        tone: toneFromScore(rainScore),
        text:
          rainScore >= 0.99
            ? `${Math.round(inputs.rainfallMm as number)} mm rainfall is in its ideal range`
            : (inputs.rainfallMm as number) < spec.rainIdeal[0]
              ? `${Math.round(inputs.rainfallMm as number)} mm rainfall is below its ${spec.rainIdeal[0]} mm ideal`
              : `${Math.round(inputs.rainfallMm as number)} mm rainfall exceeds its ${spec.rainIdeal[1]} mm ideal`,
      };

  const tempReason: CropReason = !hasTemp
    ? { tone: 'yellow', text: 'Temperature data not yet loaded from Step 2' }
    : {
        tone: toneFromScore(tempScore),
        text:
          tempScore >= 0.99
            ? `${Math.round(inputs.temperatureC as number)}°C is in its comfortable range`
            : (inputs.temperatureC as number) < spec.tempIdeal[0]
              ? `${Math.round(inputs.temperatureC as number)}°C is cooler than its ${spec.tempIdeal[0]}°C ideal`
              : `${Math.round(inputs.temperatureC as number)}°C is warmer than its ${spec.tempIdeal[1]}°C ideal`,
      };

  const seasonReason: CropReason = !seasonRaw
    ? { tone: 'yellow', text: 'Season not yet selected in Step 4' }
    : {
        tone: toneFromScore(seasonScore),
        text:
          seasonScore >= 0.75
            ? `${seasonRaw} is a main season for it`
            : seasonScore >= 0.45
              ? `${seasonRaw} is a secondary season for ${spec.name}`
              : `${seasonRaw} is off-season for ${spec.name}`,
      };

  return {
    id: spec.id,
    name: spec.name,
    score,
    fitLabel: fitLabelForScore(score),
    reasons: [soilReason, rainReason, tempReason, seasonReason],
    lastCropNote: buildLastCropNote(inputs.previousCrop, spec),
    fromBackend: false,
  };
}

export interface BackendCropInput {
  name?: string;
  display_name?: string;
  suitability_pct?: number;
}

/**
 * Ranks top 3 supported 3D crops.
 * Uses backend output as source of truth for ordering when provided (for supported crops),
 * and falls back cleanly to the transparent rule-based formula.
 */
export function computeTop3Recommendations(
  inputs: FieldInputs,
  backendCrops?: BackendCropInput[] | null
): RankedCropResult[] {
  const scoredById = new Map<SupportedCropId, RankedCropResult>();
  for (const spec of CROP_SPECS) {
    scoredById.set(spec.id, scoreSingleCrop(spec, inputs));
  }

  const ruleSorted = [...scoredById.values()].sort((a, b) => b.score - a.score);

  if (Array.isArray(backendCrops) && backendCrops.length > 0) {
    const orderedIds: SupportedCropId[] = [];
    const backendScores = new Map<SupportedCropId, number>();

    for (const bc of backendCrops) {
      const mapped = mapBackendCropId(bc.name || bc.display_name || '');
      if (mapped && !orderedIds.includes(mapped)) {
        orderedIds.push(mapped);
        if (typeof bc.suitability_pct === 'number' && !Number.isNaN(bc.suitability_pct)) {
          backendScores.set(mapped, Math.max(0.15, Math.min(1, bc.suitability_pct / 100)));
        }
      }
    }

    if (orderedIds.length > 0) {
      for (const fallbackItem of ruleSorted) {
        if (!orderedIds.includes(fallbackItem.id)) {
          orderedIds.push(fallbackItem.id);
        }
      }
      return orderedIds.slice(0, 3).map((id) => {
        const base = scoredById.get(id)!;
        const bScore = backendScores.get(id);
        // Only treat backend score as authoritative if it was explicitly returned
        const finalScore = typeof bScore === 'number' ? bScore : base.score;
        return {
          ...base,
          score: finalScore,
          fitLabel: fitLabelForScore(finalScore),
          fromBackend: typeof bScore === 'number',
        };
      });
    }
  }

  return ruleSorted.slice(0, 3);
}
