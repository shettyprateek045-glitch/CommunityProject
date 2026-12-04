import React, { Component, ErrorInfo, ReactNode, Suspense, lazy, useEffect, useState } from 'react';
import { detectWebGL } from './scenePrimitives';
import { getLabels3D, Lang3D } from './i18n3d';
import type { FarmCameraFocus, FarmProfile3DData } from './FarmProfile3DScene';

const LazyFarmProfile3DScene = lazy(() =>
  import('./FarmProfile3DScene').then((m) => ({ default: m.FarmProfile3DScene }))
);

export interface FarmProfile3DViewProps {
  data: FarmProfile3DData;
  lang?: Lang3D;
}

class FarmErrorBoundary extends Component<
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

export const FarmProfile3DView: React.FC<FarmProfile3DViewProps> = ({ data, lang = 'en' }) => {
  const t3d = getLabels3D(lang);
  const [focus, setFocus] = useState<FarmCameraFocus>('aerial');
  const [webgl] = useState<boolean>(() => detectWebGL());
  const [reducedMotion, setReducedMotion] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const fallback2D = (
    <div className="w-full h-full flex items-center justify-center p-6 bg-[#031209] text-white text-xs">
      <div className="liquid-glass rounded-2xl p-4 space-y-1.5 text-center">
        <div className="text-leaf font-bold uppercase tracking-wider">Farm Profile 3D Twin</div>
        <div>{data.landAcres} Acres &middot; ₹{Math.round(data.budgetInr).toLocaleString('en-IN')}</div>
        <div className="capitalize">{data.irrigation} &middot; {data.season}</div>
      </div>
    </div>
  );

  return (
    <div className="results3d-root relative w-full h-[340px] sm:h-[390px] rounded-2xl overflow-hidden border border-emerald-400/35 bg-[#031109] text-white shadow-xl">
      {/* Top 3 Glass Telemetry Cards + Camera Controls */}
      <div className="absolute top-3 left-3 right-3 z-20 flex items-start justify-between flex-wrap gap-2 pointer-events-none">
        <div className="flex items-center flex-wrap gap-2 pointer-events-auto">
          <div className="liquid-glass rounded-xl px-3 py-1.5 text-[11px]">
            <div className="text-[9px] uppercase tracking-wider text-white/65">{t3d.landSize}</div>
            <div className="font-bold text-white">{data.landAcres} Acres</div>
          </div>
          <div className="liquid-glass rounded-xl px-3 py-1.5 text-[11px]">
            <div className="text-[9px] uppercase tracking-wider text-white/65">{t3d.cultivationBudget}</div>
            <div className="font-bold text-amber-300">₹{Math.round(data.budgetInr).toLocaleString('en-IN')}</div>
          </div>
          <div className="liquid-glass rounded-xl px-3 py-1.5 text-[11px]">
            <div className="text-[9px] uppercase tracking-wider text-white/65">{t3d.irrigationSystem}</div>
            <div className="font-bold text-emerald-300 capitalize">{data.irrigation}</div>
          </div>
        </div>

        <div className="liquid-glass rounded-full p-0.5 flex items-center gap-1 pointer-events-auto">
          {[
            { id: 'aerial', label: t3d.aerial },
            { id: 'plot', label: t3d.plotCanal },
            { id: 'budget', label: t3d.budgetSeason },
          ].map((b) => (
            <button
              key={b.id}
              type="button"
              onClick={() => setFocus(b.id as FarmCameraFocus)}
              className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition cursor-pointer ${
                focus === b.id ? 'bg-leaf text-black' : 'text-white/80 hover:text-white'
              }`}
            >
              {b.label}
            </button>
          ))}
        </div>
      </div>

      {/* 3D Canvas */}
      <div className="w-full h-full">
        {webgl ? (
          <FarmErrorBoundary fallback={fallback2D}>
            <Suspense
              fallback={
                <div className="w-full h-full flex items-center justify-center text-xs text-white/75">
                  Loading 3D Farm Parcel...
                </div>
              }
            >
              <LazyFarmProfile3DScene data={data} focus={focus} reducedMotion={reducedMotion} />
            </Suspense>
          </FarmErrorBoundary>
        ) : (
          fallback2D
        )}
      </div>

      {/* Lower-Left Step Tag */}
      <div className="absolute bottom-3 left-3 right-3 z-20 flex items-center justify-between gap-2 pointer-events-none">
        <div className="liquid-glass rounded-full px-3 py-1 text-[11px] font-semibold text-white/95 truncate">
          {t3d.step4Badge}
        </div>
        <div className="hidden sm:block liquid-glass rounded-full px-3 py-1 text-[10px] text-white/70">
          {t3d.dragHint}
        </div>
      </div>
    </div>
  );
};

export default FarmProfile3DView;
