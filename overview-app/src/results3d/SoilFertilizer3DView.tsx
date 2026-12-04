import React, { Component, ErrorInfo, ReactNode, Suspense, lazy, useEffect, useState } from 'react';
import { detectWebGL } from './scenePrimitives';
import type { SoilFertilizer3DData, SoilFocusMode } from './SoilFertilizer3DScene';

const LazySoilFertilizer3DScene = lazy(() =>
  import('./SoilFertilizer3DScene').then((m) => ({ default: m.SoilFertilizer3DScene }))
);

export interface SoilFertilizer3DViewProps {
  data: SoilFertilizer3DData;
}

class SoilErrorBoundary extends Component<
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

export const SoilFertilizer3DView: React.FC<SoilFertilizer3DViewProps> = ({ data }) => {
  const [focusMode, setFocusMode] = useState<SoilFocusMode>('tour');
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
      <div className="liquid-glass rounded-2xl p-4 space-y-2 max-w-md text-center">
        <div className="text-leaf font-bold uppercase tracking-wider">Soil &amp; Fertilizer 3D Overview</div>
        <div>{data.soilType} · pH {data.soilPh} · N:{data.soilN} P:{data.soilP} K:{data.soilK}</div>
        <div>UREA {data.ureaBags} · DAP {data.dapBags} · MOP {data.mopBags} · FYM {data.fymTons}t</div>
      </div>
    </div>
  );

  return (
    <div className="results3d-root relative w-full h-[360px] sm:h-[420px] rounded-2xl overflow-hidden border border-emerald-400/40 bg-[#031109] text-white shadow-2xl">
      {/* Top Interactive Camera Focus Controls */}
      <div className="absolute top-3 left-3 right-3 z-20 flex items-center justify-between flex-wrap gap-2 pointer-events-none">
        <div className="liquid-glass rounded-full px-3 py-1 text-[11px] font-semibold flex items-center gap-2 pointer-events-auto">
          <span className="text-leaf">📷 Soil Vision AI</span>
          <span className="text-white/50">&middot;</span>
          <span className="text-white/90">{data.soilType || 'Clay Loam'}</span>
        </div>

        <div className="liquid-glass rounded-full p-0.5 flex items-center flex-wrap gap-1 pointer-events-auto">
          {[
            { id: 'tour', label: 'Auto Tour' },
            { id: 'soil', label: 'Soil & SoilGrids' },
            { id: 'npk', label: 'N-P-K Tubes' },
            { id: 'fertilizer', label: 'Fertilizer Bags' },
          ].map((btn) => (
            <button
              key={btn.id}
              type="button"
              onClick={() => setFocusMode(btn.id as SoilFocusMode)}
              className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition cursor-pointer ${
                focusMode === btn.id ? 'bg-leaf text-black' : 'text-white/80 hover:text-white'
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>
      </div>

      {/* Floating ISRIC SoilGrids 2.0 Glass Panel (shown smoothly in Soil / Tour overview) */}
      {(focusMode === 'soil' || focusMode === 'tour') && (
        <div className="hidden md:block absolute top-14 right-3 z-20 w-[235px] pointer-events-none">
          <div className="liquid-glass-strong rounded-2xl p-3 space-y-1.5 text-[11px] border border-emerald-400/35">
            <div className="font-bold text-white tracking-wide flex items-center justify-between">
              <span>ISRIC SOILGRIDS 2.0 ESTIMATE</span>
            </div>
            <div className="text-[10px] font-mono text-emerald-300">
              {data.lat.toFixed(4)}° N, {data.lon.toFixed(4)}° E
            </div>
            <div className="grid grid-cols-2 gap-x-2 gap-y-1 pt-1 border-t border-white/10">
              <span className="text-white/70">pH Level</span>
              <span className="text-right font-bold text-amber-300">{data.soilPh.toFixed(1)}</span>
              <span className="text-white/70">Sand %</span>
              <span className="text-right font-bold text-white">{data.sandPct}%</span>
              <span className="text-white/70">Clay %</span>
              <span className="text-right font-bold text-white">{data.clayPct}%</span>
              <span className="text-white/70">Org. Carbon</span>
              <span className="text-right font-bold text-emerald-300">{data.orgCarbon} g/kg</span>
              <span className="text-white/70">Soil Class</span>
              <span className="text-right font-bold text-leaf">{data.soilGridsClass}</span>
            </div>
          </div>
        </div>
      )}

      {/* 3D Canvas Stage */}
      <div className="w-full h-full">
        {webgl ? (
          <SoilErrorBoundary fallback={fallback2D}>
            <Suspense
              fallback={
                <div className="w-full h-full flex items-center justify-center text-xs text-white/75">
                  Loading 3D Soil &amp; Fertilizer Lab...
                </div>
              }
            >
              <LazySoilFertilizer3DScene
                data={data}
                focusMode={focusMode}
                reducedMotion={reducedMotion}
              />
            </Suspense>
          </SoilErrorBoundary>
        ) : (
          fallback2D
        )}
      </div>

      {/* Lower-Left Step Indicator & Controls Hint */}
      <div className="absolute bottom-3 left-3 right-3 z-20 flex items-center justify-between gap-2 pointer-events-none">
        <div className="liquid-glass rounded-full px-3 py-1 text-[11px] font-semibold text-white/95 truncate">
          <span className="text-leaf font-bold">STEP 3 OF 7</span> &middot; Soil &amp; Fertilizer &middot; SoilGrids &middot; Soil Health Card &middot; Fertilizer plan
        </div>
        <div className="hidden sm:block liquid-glass rounded-full px-3 py-1 text-[10px] text-white/70">
          Drag to orbit &middot; Scroll to zoom
        </div>
      </div>
    </div>
  );
};

export default SoilFertilizer3DView;
