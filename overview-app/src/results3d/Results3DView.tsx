import React, { Component, ErrorInfo, ReactNode, Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { motion, MotionConfig } from 'framer-motion';
import { ChevronDown, ChevronUp, Sprout } from 'lucide-react';
import { getLabels3D, Lang3D } from './i18n3d';
import {
  BackendCropInput,
  computeTop3Recommendations,
  DEV_TEST_SCENARIOS,
  FieldInputs,
  RankedCropResult,
  SupportedCropId,
} from './cropScoring';

const LazyCropFieldScene = lazy(() =>
  import('./CropFieldScene').then((mod) => ({ default: mod.CropFieldScene }))
);

export interface Results3DViewProps {
  inputs: FieldInputs;
  backendCrops?: BackendCropInput[] | null;
  onJumpToStep?: (step: number) => void;
  onProceedToStep7?: () => void;
  onOpenClassicView?: () => void;
  lang?: Lang3D;
}

function detectWebGLSupport(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
    return Boolean(gl);
  } catch {
    return false;
  }
}

class SceneErrorBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { hasError: boolean }
> {
  constructor(props: { fallback: ReactNode; children: ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }

  componentDidCatch(_err: Error, _info: ErrorInfo) {
    // Handled via clean 2D card fallback
  }

  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

const DOT_COLOR: Record<'green' | 'yellow' | 'red', string> = {
  green: 'bg-lime-400 shadow-[0_0_8px_rgba(163,230,53,0.7)]',
  yellow: 'bg-warn shadow-[0_0_8px_rgba(245,158,11,0.6)]',
  red: 'bg-danger shadow-[0_0_8px_rgba(220,38,38,0.6)]',
};

const FIT_BADGE_STYLE: Record<RankedCropResult['fitLabel'], string> = {
  'Strong fit': 'bg-lime-400 text-night-950',
  'Possible fit': 'bg-warn text-night-950',
  'Weak fit': 'bg-danger text-white',
};

const FIT_BAR_STYLE: Record<RankedCropResult['fitLabel'], string> = {
  'Strong fit': 'bg-lime-400',
  'Possible fit': 'bg-warn',
  'Weak fit': 'bg-danger',
};

export const Results3DView: React.FC<Results3DViewProps> = ({
  inputs,
  backendCrops,
  onJumpToStep,
  onProceedToStep7,
  onOpenClassicView,
  lang = 'en',
}) => {
  const t3d = getLabels3D(lang);
  const fitText = (label: RankedCropResult['fitLabel']) =>
    label === 'Strong fit' ? t3d.strongFit : label === 'Possible fit' ? t3d.possibleFit : t3d.weakFit;
  const isDevEnv =
    import.meta.env.DEV ||
    (typeof window !== 'undefined' &&
      (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'));

  const [scenarioId, setScenarioId] = useState<string>('live');
  const [mobileFieldOpen, setMobileFieldOpen] = useState<boolean>(false);
  const [reducedMotion, setReducedMotion] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });
  const [webglReady] = useState<boolean>(() => detectWebGLSupport());

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const activeScenario = useMemo(
    () => (isDevEnv ? DEV_TEST_SCENARIOS.find((s) => s.id === scenarioId) || null : null),
    [isDevEnv, scenarioId]
  );

  const effectiveInputs: FieldInputs = activeScenario ? activeScenario.inputs : inputs;
  const effectiveBackend = activeScenario ? null : backendCrops;

  const top3 = useMemo(
    () => computeTop3Recommendations(effectiveInputs, effectiveBackend),
    [effectiveInputs, effectiveBackend]
  );

  const [selectedCropId, setSelectedCropId] = useState<SupportedCropId>(top3[0]?.id || 'rice');

  // Reset default selection to #1 whenever live inputs or test scenario changes
  useEffect(() => {
    if (top3[0]?.id) {
      setSelectedCropId(top3[0].id);
    }
  }, [top3]);

  const selectedCrop = top3.find((c) => c.id === selectedCropId) || top3[0];
  const card1 = top3[0];
  const secondaryCards = top3.slice(1, 3);

  const jumpStep = (step: number) => {
    if (onJumpToStep) onJumpToStep(step);
  };

  const renderMissingLink = (step: number) => (
    <button
      type="button"
      onClick={() => jumpStep(step)}
      className="text-xs font-medium text-leaf hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-leaf rounded cursor-pointer"
    >
      {t3d.addInStep} {step}
    </button>
  );

  const renderEditButton = (step: number, label: string) => (
    <button
      type="button"
      onClick={() => jumpStep(step)}
      aria-label={`Edit ${label} in step ${step}`}
      className="text-[11px] font-medium text-white/65 hover:text-leaf underline-offset-2 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-leaf rounded px-1 cursor-pointer shrink-0"
    >
      {t3d.edit}
    </button>
  );

  const fieldSummaryRows = (
    <div className="space-y-3 text-sm font-body">
      {/* Location */}
      <div className="flex items-start justify-between gap-2 pb-2 border-b border-white/10">
        <div className="min-w-0">
          <div className="text-[11px] uppercase tracking-wider text-white/60">{t3d.location}</div>
          {effectiveInputs.locationName ? (
            <div className="text-white font-medium leading-snug break-words">{effectiveInputs.locationName}</div>
          ) : (
            renderMissingLink(1)
          )}
        </div>
        {effectiveInputs.locationName && renderEditButton(1, 'location')}
      </div>

      {/* Soil */}
      <div className="flex items-start justify-between gap-2 pb-2 border-b border-white/10">
        <div className="min-w-0">
          <div className="text-[11px] uppercase tracking-wider text-white/60">{t3d.soil}</div>
          {effectiveInputs.soilType ? (
            <div className="flex items-center flex-wrap gap-1.5 mt-0.5">
              <span className="text-white font-medium">{effectiveInputs.soilType}</span>
              {effectiveInputs.soilFromPhoto && (
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-leaf/20 text-leaf border border-leaf/40">
                  {t3d.fromSoilPhoto}
                </span>
              )}
            </div>
          ) : (
            renderMissingLink(3)
          )}
        </div>
        {effectiveInputs.soilType && renderEditButton(3, 'soil type')}
      </div>

      {/* Rainfall & Temperature */}
      <div className="flex items-start justify-between gap-2 pb-2 border-b border-white/10">
        <div className="grid grid-cols-2 gap-3 flex-1">
          <div>
            <div className="text-[11px] uppercase tracking-wider text-white/60">{t3d.rainfall}</div>
            {effectiveInputs.rainfallMm !== null ? (
              <div className="text-white font-medium">{Math.round(effectiveInputs.rainfallMm)} mm</div>
            ) : (
              renderMissingLink(2)
            )}
          </div>
          <div>
            <div className="text-[11px] uppercase tracking-wider text-white/60">{t3d.temperature}</div>
            {effectiveInputs.temperatureC !== null ? (
              <div className="text-white font-medium">{Math.round(effectiveInputs.temperatureC)}°C</div>
            ) : (
              renderMissingLink(2)
            )}
          </div>
        </div>
        {(effectiveInputs.rainfallMm !== null || effectiveInputs.temperatureC !== null) &&
          renderEditButton(2, 'weather')}
      </div>

      {/* Season, Water Availability, Farm Size */}
      <div className="flex items-start justify-between gap-2 pb-2 border-b border-white/10">
        <div className="space-y-1 flex-1">
          <div className="text-[11px] uppercase tracking-wider text-white/60">{t3d.seasonFarmProfile}</div>
          {effectiveInputs.season || effectiveInputs.waterAvailability ? (
            <div className="text-white font-medium flex flex-wrap gap-x-2 gap-y-0.5 text-xs">
              <span>{effectiveInputs.season || '—'}</span>
              <span className="text-white/40">·</span>
              <span className="capitalize">{effectiveInputs.waterAvailability || '—'} water</span>
              {effectiveInputs.farmSizeAcres !== null && (
                <>
                  <span className="text-white/40">·</span>
                  <span>{effectiveInputs.farmSizeAcres} acres</span>
                </>
              )}
            </div>
          ) : (
            renderMissingLink(4)
          )}
        </div>
        {(effectiveInputs.season || effectiveInputs.waterAvailability) && renderEditButton(4, 'farm profile')}
      </div>

      {/* Last crop */}
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="text-[11px] uppercase tracking-wider text-white/60">{t3d.lastCrop}</div>
          {effectiveInputs.previousCrop ? (
            <div className="text-white font-medium capitalize">{effectiveInputs.previousCrop}</div>
          ) : (
            renderMissingLink(5)
          )}
        </div>
        {effectiveInputs.previousCrop && renderEditButton(5, 'last crop')}
      </div>

      {/* Step Breadcrumb */}
      <div className="pt-2 text-[11px] text-white/60 leading-relaxed border-t border-white/10">
        Location &rarr; Weather &rarr; Soil &rarr; Farm Profile &rarr; Last Crop &rarr;{' '}
        <span className="text-leaf font-semibold">Results</span>
      </div>
    </div>
  );

  const flat2DFallback = (
    <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-b from-[#07150d] via-black to-black">
      <div className="liquid-glass rounded-2xl p-6 max-w-sm space-y-2">
        <div className="text-xs uppercase tracking-widest text-leaf">2D Fallback View</div>
        <h3 className="font-heading italic text-3xl text-white">{selectedCrop?.name}</h3>
        <p className="text-xs text-white/75">
          {effectiveInputs.soilType || 'Soil ready'} &middot;{' '}
          {effectiveInputs.rainfallMm !== null ? `${Math.round(effectiveInputs.rainfallMm)} mm` : 'Weather pending'} &middot;{' '}
          {effectiveInputs.temperatureC !== null ? `${Math.round(effectiveInputs.temperatureC)}°C` : ''}
        </p>
      </div>
    </div>
  );

  return (
    <MotionConfig reducedMotion="user">
      <div className="results3d-root relative w-full bg-night-900 text-white font-body rounded-3xl overflow-hidden border border-white/20 shadow-2xl min-[901px]:h-[760px]">
        {/* Top Header Overlay */}
        <header className="relative min-[901px]:absolute min-[901px]:top-4 min-[901px]:left-4 min-[901px]:right-4 z-20 flex items-center justify-between flex-wrap gap-3 px-4 py-3 min-[901px]:p-0 bg-black/80 min-[901px]:bg-transparent border-b border-white/10 min-[901px]:border-none">
          <div className="flex items-center gap-2.5">
            <span className="liquid-glass h-9 w-9 rounded-full flex items-center justify-center text-leaf">
              <Sprout size={18} strokeWidth={1.6} />
            </span>
            <span className="font-heading italic text-2xl tracking-tight text-white">AgroProfit AI</span>
          </div>

          <div className="flex items-center flex-wrap gap-2">
            {isDevEnv && (
              <label className="liquid-glass rounded-full px-3 py-1.5 flex items-center gap-2 text-xs text-white/85">
                <span className="text-[10px] uppercase tracking-wider text-leaf font-semibold">Test scenarios</span>
                <select
                  aria-label="Test scenarios"
                  value={scenarioId}
                  onChange={(e) => setScenarioId(e.target.value)}
                  className="bg-black/80 text-white text-xs rounded-lg px-2 py-0.5 border border-white/20 focus:outline-none focus:border-leaf cursor-pointer"
                >
                  <option value="live">Live Field Data (Steps 1–5)</option>
                  {DEV_TEST_SCENARIOS.map((sc) => (
                    <option key={sc.id} value={sc.id}>
                      {sc.label}
                    </option>
                  ))}
                </select>
              </label>
            )}

            <div className="liquid-glass rounded-full px-3 py-1.5 flex items-center gap-2 text-xs text-white/85">
              <span className="bg-leaf text-black font-semibold px-2 py-0.5 rounded-full text-[10px] uppercase tracking-wider">
                3D Results
              </span>
              <span className="hidden sm:inline">Farmer Decision Dashboard &middot; 3D field</span>
            </div>
          </div>
        </header>

        {/* 3D Field Canvas Stage (Full background on >900px desktop, 40% top stage on <=900px mobile) */}
        <div className="relative h-[40vh] min-h-[260px] min-[901px]:absolute min-[901px]:inset-0 min-[901px]:h-full z-0">
          {webglReady ? (
            <SceneErrorBoundary fallback={flat2DFallback}>
              <Suspense
                fallback={
                  <div className="w-full h-full flex items-center justify-center bg-black text-white/75 text-sm">
                    Loading 3D field simulation...
                  </div>
                }
              >
                <LazyCropFieldScene
                  cropId={selectedCrop?.id || 'rice'}
                  soilType={effectiveInputs.soilType}
                  rainfallMm={effectiveInputs.rainfallMm}
                  temperatureC={effectiveInputs.temperatureC}
                  reducedMotion={reducedMotion}
                />
              </Suspense>
            </SceneErrorBoundary>
          ) : (
            flat2DFallback
          )}
        </div>

        {/* Bottom Center Control Hint (Desktop) */}
        <div className="hidden min-[901px]:flex items-center justify-center gap-3 absolute bottom-4 left-1/2 -translate-x-1/2 z-20 pointer-events-none">
          <span className="liquid-glass rounded-full px-4 py-1.5 text-xs text-white/75">
            {reducedMotion ? 'Reduced motion active · Click a crop card to preview' : 'Drag to rotate · Scroll to zoom · Click crop to switch'}
          </span>
        </div>

        {/* Left Panel: "Your field today" (Read-Only Summary) */}
        <aside className="relative min-[901px]:absolute min-[901px]:top-20 min-[901px]:left-5 min-[901px]:w-[290px] z-20 p-3 min-[901px]:p-0">
          <div className="liquid-glass rounded-[1.25rem] p-4 max-[900px]:backdrop-blur-md">
            <button
              type="button"
              onClick={() => setMobileFieldOpen((v) => !v)}
              aria-expanded={mobileFieldOpen}
              className="w-full flex items-center justify-between text-left min-[901px]:cursor-default focus-visible:outline focus-visible:outline-2 focus-visible:outline-leaf rounded"
            >
              <div>
                <div className="text-[10px] uppercase tracking-[0.14em] text-leaf font-semibold">{t3d.readOnlySummary}</div>
                <h2 className="font-heading italic text-2xl text-white leading-tight">{t3d.yourFieldToday}</h2>
              </div>
              <span className="min-[901px]:hidden text-white/80">
                {mobileFieldOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
              </span>
            </button>

            <div className={`${mobileFieldOpen ? 'block' : 'hidden'} min-[901px]:block mt-3`}>
              {fieldSummaryRows}
            </div>
          </div>
        </aside>

        {/* Right Panel: "Top 3 recommended crops" */}
        <aside className="relative min-[901px]:absolute min-[901px]:top-20 min-[901px]:right-5 min-[901px]:w-[360px] min-[901px]:max-h-[calc(100%-6.5rem)] min-[901px]:overflow-y-auto z-20 p-3 pt-0 min-[901px]:p-0">
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="liquid-glass-strong rounded-[1.25rem] p-5 space-y-4 max-[900px]:backdrop-blur-md"
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-[10px] uppercase tracking-[0.14em] text-white/60">{t3d.bestFitTitle}</div>
                <h2 className="font-heading italic text-2xl text-white leading-tight">{t3d.top3Crops}</h2>
              </div>
            </div>

            {/* Cards Container: stacked on desktop, horizontal swipe row on mobile <=900px */}
            <div className="space-y-3 max-[900px]:flex max-[900px]:space-y-0 max-[900px]:gap-3 max-[900px]:overflow-x-auto max-[900px]:snap-x max-[900px]:pb-1">
              {/* #1 Large Card */}
              {card1 && (
                <button
                  type="button"
                  onClick={() => setSelectedCropId(card1.id)}
                  aria-pressed={selectedCropId === card1.id}
                  className={`w-full max-[900px]:min-w-[260px] max-[900px]:snap-start text-left rounded-2xl p-4 border transition cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-lime-400 ${
                    selectedCropId === card1.id
                      ? 'bg-white/10 border-lime-400 shadow-[0_0_24px_rgba(163,230,53,0.18)]'
                      : 'bg-white/[0.04] border-white/20 hover:border-white/35'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-baseline gap-2">
                      <span className="text-xs font-semibold text-lime-400">#1</span>
                      <span className="font-heading italic text-4xl text-white leading-none">{card1.name}</span>
                    </div>
                    <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${FIT_BADGE_STYLE[card1.fitLabel]}`}>
                      {fitText(card1.fitLabel)}
                    </span>
                  </div>
                  <div className="mt-3 h-1.5 w-full rounded-full bg-white/15 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${FIT_BAR_STYLE[card1.fitLabel]}`}
                      style={{ width: `${Math.round(card1.score * 100)}%` }}
                    />
                  </div>
                </button>
              )}

              {/* #2 and #3 Smaller Cards */}
              <div className="space-y-2 max-[900px]:flex max-[900px]:space-y-0 max-[900px]:gap-3">
                {secondaryCards.map((crop, idx) => {
                  const isSel = selectedCropId === crop.id;
                  return (
                    <button
                      key={crop.id}
                      type="button"
                      onClick={() => setSelectedCropId(crop.id)}
                      aria-pressed={isSel}
                      className={`w-full max-[900px]:min-w-[215px] max-[900px]:snap-start text-left rounded-xl p-3 border transition cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-lime-400 ${
                        isSel
                          ? 'bg-white/10 border-lime-400'
                          : 'bg-white/[0.04] border-white/20 hover:border-white/35'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-baseline gap-1.5">
                          <span className="text-[11px] font-semibold text-white/60">#{idx + 2}</span>
                          <span className="font-heading italic text-2xl text-white leading-none">{crop.name}</span>
                        </div>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${FIT_BADGE_STYLE[crop.fitLabel]}`}>{fitText(crop.fitLabel)}</span>
                      </div>
                      <div className="mt-2 h-1 w-full rounded-full bg-white/15 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${FIT_BAR_STYLE[crop.fitLabel]}`}
                          style={{ width: `${Math.round(crop.score * 100)}%` }}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Why This Crop: 4 Dotted Reasons + Last Crop Note */}
            {selectedCrop && (
              <div className="pt-2 border-t border-white/15 space-y-2.5">
                <div className="text-xs uppercase tracking-wider text-white/65 font-semibold">
                  {t3d.whyThisCrop} ({selectedCrop.name})
                </div>
                <ul className="space-y-1.5 text-xs text-white/90">
                  {selectedCrop.reasons.map((r, i) => (
                    <li key={i} className="flex items-center gap-2">
                      <span className={`w-2 h-2 rounded-full shrink-0 ${DOT_COLOR[r.tone]}`} />
                      <span>{r.text}</span>
                    </li>
                  ))}
                </ul>

                {selectedCrop.lastCropNote && (
                  <div className="p-2.5 rounded-xl bg-white/[0.04] border border-white/15 text-xs text-white/85">
                    <span className="text-leaf font-semibold">{t3d.lastCrop}: </span>
                    {selectedCrop.lastCropNote}
                  </div>
                )}
              </div>
            )}

            {/* Honest Disclaimer Line */}
            <p className="text-[11px] text-white/65 leading-relaxed pt-1 border-t border-white/10">
              {t3d.disclaimer}
            </p>

            {/* Optional Next Action / Existing Economics Drawer Links */}
            {(onProceedToStep7 || onOpenClassicView) && (
              <div className="flex items-center flex-wrap gap-2 pt-1">
                {onProceedToStep7 && (
                  <button
                    type="button"
                    onClick={onProceedToStep7}
                    className="flex-1 py-2 px-3 rounded-xl bg-leaf hover:bg-lime-300 text-black font-semibold text-xs transition cursor-pointer"
                  >
                    {t3d.mandiAiVerify}
                  </button>
                )}
                {onOpenClassicView && (
                  <button
                    type="button"
                    onClick={onOpenClassicView}
                    className="py-2 px-3 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-medium border border-white/20 transition cursor-pointer"
                  >
                    {t3d.costStores}
                  </button>
                )}
              </div>
            )}
          </motion.div>
        </aside>
      </div>
    </MotionConfig>
  );
};

export default Results3DView;
