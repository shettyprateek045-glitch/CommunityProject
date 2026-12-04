import React, { Component, ErrorInfo, ReactNode, Suspense, lazy, useEffect, useState } from 'react';
import { detectWebGL } from './scenePrimitives';
import type {
  FiveYearTabMode,
  FiveYearWeatherInput,
  MonthlyClimateDatum,
  WeatherStageMode,
} from './Weather3DScene';

const LazyWeather3DScene = lazy(() =>
  import('./Weather3DScene').then((m) => ({ default: m.Weather3DScene }))
);

export interface Weather3DViewProps {
  initialMode: WeatherStageMode;
  fiveYearTab?: FiveYearTabMode;
  monthlyClimate: MonthlyClimateDatum[];
  fiveYearData?: FiveYearWeatherInput | null;
  heightClassName?: string;
}

class WeatherErrorBoundary extends Component<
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
  componentDidCatch(_e: Error, _info: ErrorInfo) {}
  render() {
    return this.state.hasError ? this.props.fallback : this.props.children;
  }
}

const YEAR_LEGEND = [
  { yr: '2021', dot: 'bg-blue-500' },
  { yr: '2022', dot: 'bg-emerald-500' },
  { yr: '2023', dot: 'bg-amber-500' },
  { yr: '2024', dot: 'bg-rose-500' },
  { yr: '2025', dot: 'bg-purple-500' },
];

export const Weather3DView: React.FC<Weather3DViewProps> = ({
  initialMode,
  fiveYearTab = 'rainfall',
  monthlyClimate,
  fiveYearData = null,
  heightClassName = 'h-[340px] sm:h-[380px]',
}) => {
  const [mode, setMode] = useState<WeatherStageMode>(initialMode);
  const [hoveredMonthIdx, setHoveredMonthIdx] = useState<number | null>(null);
  const [webgl] = useState<boolean>(() => detectWebGL());
  const [reducedMotion, setReducedMotion] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const hoveredDatum =
    hoveredMonthIdx !== null && monthlyClimate[hoveredMonthIdx]
      ? monthlyClimate[hoveredMonthIdx]
      : null;

  const fallback2D = (
    <div className="w-full h-full flex flex-col justify-center p-4 bg-[#031209] text-white text-xs space-y-2">
      <div className="text-leaf font-semibold uppercase tracking-wider">Monthly Climate Overview</div>
      <div className="grid grid-cols-6 gap-1.5">
        {monthlyClimate.slice(0, 12).map((d) => (
          <div key={d.month} className="p-1.5 rounded bg-white/10 text-center">
            <div className="font-bold text-emerald-300">{d.month}</div>
            <div>{Math.round(d.rainfall_mm)}mm</div>
            <div className="text-amber-300">{Math.round(d.temp_c)}°C</div>
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <div
      className={`results3d-root relative w-full ${heightClassName} rounded-2xl overflow-hidden border border-emerald-500/35 bg-[#031109] text-white shadow-xl`}
    >
      {/* Top HUD Bar */}
      <div className="absolute top-2.5 left-3 right-3 z-20 flex items-center justify-between flex-wrap gap-2 pointer-events-none">
        <div className="liquid-glass rounded-full px-3 py-1 flex items-center gap-2 text-[11px] pointer-events-auto">
          {mode === 'history' ? (
            <div className="flex items-center flex-wrap gap-2">
              {fiveYearTab === 'comparison' ? (
                <>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-white" /> 5-Yr Avg
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-sky-400" /> 2026 Current
                  </span>
                </>
              ) : (
                <>
                  {YEAR_LEGEND.map((y) => (
                    <span key={y.yr} className="inline-flex items-center gap-1 text-white/90">
                      <span className={`w-2 h-2 rounded-full ${y.dot}`} /> {y.yr}
                    </span>
                  ))}
                  <span className="inline-flex items-center gap-1 font-semibold text-white">
                    <span className="w-3 h-0.5 rounded-full bg-white" /> 5-yr avg
                  </span>
                </>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1.5 text-white/95">
                <span className="w-2.5 h-2.5 rounded-sm bg-blue-500" /> Rainfall (mm)
              </span>
              <span className="inline-flex items-center gap-1.5 text-amber-300">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400" /> Avg Temp (°C)
              </span>
            </div>
          )}
        </div>

        {/* Camera Stage Controls (Interactive Fly-Through / Monthly / 5-Year) */}
        <div className="liquid-glass rounded-full p-0.5 flex items-center gap-1 pointer-events-auto">
          <button
            type="button"
            onClick={() => setMode('monthly')}
            className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition cursor-pointer ${
              mode === 'monthly' ? 'bg-leaf text-black' : 'text-white/80 hover:text-white'
            }`}
          >
            Monthly 3D
          </button>
          {fiveYearData && (
            <>
              <button
                type="button"
                onClick={() => setMode('history')}
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition cursor-pointer ${
                  mode === 'history' ? 'bg-leaf text-black' : 'text-white/80 hover:text-white'
                }`}
              >
                5-Year 3D
              </button>
              <button
                type="button"
                onClick={() => setMode('tour')}
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition cursor-pointer ${
                  mode === 'tour' ? 'bg-leaf text-black' : 'text-white/80 hover:text-white'
                }`}
              >
                Fly-Through
              </button>
            </>
          )}
        </div>
      </div>

      {/* Interactive Hover Readout */}
      {hoveredDatum && (
        <div className="absolute top-12 left-1/2 -translate-x-1/2 z-20 pointer-events-none liquid-glass-strong rounded-full px-3.5 py-1 text-xs font-semibold text-white">
          <span className="text-leaf">{hoveredDatum.month}</span> &middot;{' '}
          {Math.round(hoveredDatum.rainfall_mm)} mm &middot;{' '}
          <span className="text-amber-300">{Number(hoveredDatum.temp_c).toFixed(1)}°C avg</span>
        </div>
      )}

      {/* 3D Canvas */}
      <div className="w-full h-full">
        {webgl ? (
          <WeatherErrorBoundary fallback={fallback2D}>
            <Suspense
              fallback={
                <div className="w-full h-full flex items-center justify-center text-xs text-white/75">
                  Loading 3D Weather Telemetry...
                </div>
              }
            >
              <LazyWeather3DScene
                mode={mode}
                fiveYearTab={fiveYearTab}
                monthlyClimate={monthlyClimate}
                fiveYearData={fiveYearData}
                hoveredMonthIdx={hoveredMonthIdx}
                onHoverMonth={setHoveredMonthIdx}
                reducedMotion={reducedMotion}
              />
            </Suspense>
          </WeatherErrorBoundary>
        ) : (
          fallback2D
        )}
      </div>

      {/* Lower-Left Step Badge & Interaction Hint */}
      <div className="absolute bottom-2.5 left-3 right-3 z-20 flex items-center justify-between gap-2 pointer-events-none">
        <div className="liquid-glass rounded-full px-3 py-1 text-[11px] font-semibold text-white/95 truncate">
          <span className="text-leaf font-bold">STEP 2 OF 7</span> &middot; Weather &middot; Rainfall &middot; Temperature &middot; 5-year history
        </div>
        <div className="hidden sm:block liquid-glass rounded-full px-3 py-1 text-[10px] text-white/70">
          Drag to orbit &middot; Scroll to zoom
        </div>
      </div>
    </div>
  );
};

export default Weather3DView;
