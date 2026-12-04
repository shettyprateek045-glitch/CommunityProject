import React, { Component, ErrorInfo, ReactNode, Suspense, lazy, useEffect, useState } from 'react';
import { detectWebGL } from './scenePrimitives';
import type { RotationCropOption } from './LastCrop3DScene';

const LazyLastCrop3DScene = lazy(() =>
  import('./LastCrop3DScene').then((m) => ({ default: m.LastCrop3DScene }))
);

export interface LastCrop3DViewProps {
  crops: RotationCropOption[];
  selectedCropKey: string;
  contextSummary: string;
  onSelectCrop: (cropKey: string) => void;
}

class LastCropErrorBoundary extends Component<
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

export const LastCrop3DView: React.FC<LastCrop3DViewProps> = ({
  crops,
  selectedCropKey,
  contextSummary,
  onSelectCrop,
}) => {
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

  const selectedObj = crops.find((c) => c.key === selectedCropKey) || crops[0];

  const fallback2D = (
    <div className="w-full h-full flex items-center justify-center p-6 bg-[#031209] text-white text-xs">
      <div className="liquid-glass rounded-2xl p-4 text-center space-y-2">
        <div className="text-leaf font-bold">✔ Previous crop: {selectedObj?.name}</div>
        <div className="text-white/75">{contextSummary}</div>
      </div>
    </div>
  );

  return (
    <div className="results3d-root relative w-full h-[340px] sm:h-[390px] rounded-2xl overflow-hidden border border-emerald-400/35 bg-[#031109] text-white shadow-xl">
      {/* Top Active Selection Pill */}
      <div className="absolute top-3 left-3 right-3 z-20 flex items-center justify-between flex-wrap gap-2 pointer-events-none">
        <div className="liquid-glass-strong rounded-full px-3.5 py-1.5 text-xs font-semibold text-white flex items-center gap-2 border border-leaf/40">
          <span className="text-leaf">✔</span>
          <span>Previous crop:</span>
          <strong className="text-leaf">{selectedObj ? `${selectedObj.icon} ${selectedObj.name}` : selectedCropKey}</strong>
        </div>

        <div className="hidden sm:block liquid-glass rounded-full px-3 py-1 text-[10px] text-white/75">
          Click any 3D crop card to select
        </div>
      </div>

      {/* 3D Canvas */}
      <div className="w-full h-full">
        {webgl ? (
          <LastCropErrorBoundary fallback={fallback2D}>
            <Suspense
              fallback={
                <div className="w-full h-full flex items-center justify-center text-xs text-white/75">
                  Loading 3D Crop Rotation Gallery...
                </div>
              }
            >
              <LazyLastCrop3DScene
                crops={crops}
                selectedCropKey={selectedCropKey}
                onSelectCrop={onSelectCrop}
                reducedMotion={reducedMotion}
              />
            </Suspense>
          </LastCropErrorBoundary>
        ) : (
          fallback2D
        )}
      </div>

      {/* Bottom Farm Context Chip + Lower-Left Step Tag */}
      <div className="absolute bottom-3 left-3 right-3 z-20 flex items-center justify-between flex-wrap gap-2 pointer-events-none">
        <div className="liquid-glass rounded-full px-3 py-1 text-[11px] font-semibold text-white/95 truncate">
          <span className="text-leaf font-bold">STEP 5 OF 7</span> &middot; Last Crop &middot; Previous crop &amp; soil rotation impact
        </div>
        {contextSummary && (
          <div className="hidden md:block liquid-glass rounded-full px-3 py-1 text-[10px] text-emerald-200 truncate max-w-[440px]">
            {contextSummary}
          </div>
        )}
      </div>
    </div>
  );
};

export default LastCrop3DView;
