export interface AgroBridgeState {
  currentStep: number;
  currentLang: 'en' | 'kn' | 'hi';
  isPerformanceMode: boolean;
  stepTitles: string[];
  completeness: {
    pct: number;
    doneCount: number;
    total: number;
    nextMissingStep: number | null;
  };
  farmContext: Record<string, any>;
  top3Crops: Array<{
    crop?: string;
    name?: string;
    score?: number;
    confidence?: number;
    net_profit?: number;
    profit_inr?: number;
    roi_pct?: number;
    suitability?: string;
  }>;
  selectedCrop: string;
}

export interface CorridorDoorMeta {
  id: number; // 1..9 for steps, 10 for Advanced Tools
  kind: 'step' | 'tools';
  title: string;
  side: 'left' | 'right' | 'end';
  zPos: number;
}

export interface CorridorProgress {
  completedSteps: number[];
  unlockedUpTo: number; // 1..10
  lastVisitedDoor: number | null;
  simpleView: boolean;
  lampNight: boolean;
}

const PROGRESS_KEY = 'agroprofit_corridor_progress_v1';

export function loadCorridorProgress(): CorridorProgress {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        completedSteps: Array.isArray(parsed.completedSteps) ? parsed.completedSteps : [],
        unlockedUpTo: typeof parsed.unlockedUpTo === 'number' ? Math.max(1, Math.min(10, parsed.unlockedUpTo)) : 1,
        lastVisitedDoor: typeof parsed.lastVisitedDoor === 'number' ? parsed.lastVisitedDoor : null,
        simpleView: Boolean(parsed.simpleView),
        lampNight: Boolean(parsed.lampNight),
      };
    }
  } catch {
    // ignore storage errors
  }
  return {
    completedSteps: [],
    unlockedUpTo: 1,
    lastVisitedDoor: null,
    simpleView: false,
    lampNight: false,
  };
}

export function saveCorridorProgress(p: CorridorProgress): void {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(p));
  } catch {
    // ignore storage errors
  }
}

export function detectWebGLSupport(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') || canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
    );
  } catch {
    return false;
  }
}
