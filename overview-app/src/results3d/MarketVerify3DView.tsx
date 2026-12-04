import React, { Component, ErrorInfo, ReactNode, Suspense, lazy, useEffect, useState } from 'react';
import { detectWebGL } from './scenePrimitives';
import type { MarketCameraFocus, Step7CropPriceDatum } from './MarketVerify3DScene';

const LazyMarketVerify3DScene = lazy(() =>
  import('./MarketVerify3DScene').then((m) => ({ default: m.MarketVerify3DScene }))
);

export interface MarketVerify3DViewProps {
  crops: Step7CropPriceDatum[];
  mandiName: string;
  llmStatus: {
    connected: boolean;
    provider_name: string;
    greeting?: string;
  };
  onQuickChip?: (text: string) => void;
  onChooseUpload?: () => void;
  onPrint?: () => void;
}

class MarketErrorBoundary extends Component<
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

export const MarketVerify3DView: React.FC<MarketVerify3DViewProps> = ({
  crops,
  mandiName,
  llmStatus,
  onQuickChip,
  onChooseUpload,
  onPrint,
}) => {
  const safeCrops: Step7CropPriceDatum[] = crops && crops.length > 0
    ? crops
    : [
        {
          display_name: 'Sunflower',
          price_1m_ago_inr: 5078,
          current_price_inr: 5367,
          diff_inr: 289,
          change_pct: 5.7,
          direction: 'up',
        },
      ];

  const [selectedIdx, setSelectedIdx] = useState<number>(0);
  const [focus, setFocus] = useState<MarketCameraFocus>('all');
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

  const activeCrop = safeCrops[selectedIdx] || safeCrops[0];

  const fallback2D = (
    <div className="w-full h-full flex items-center justify-center p-6 bg-[#031209] text-white text-xs">
      <div className="liquid-glass rounded-2xl p-4 space-y-2 text-center">
        <div className="text-leaf font-bold">{activeCrop.display_name} 30-Day Comparison</div>
        <div>₹{activeCrop.price_1m_ago_inr} &rarr; ₹{activeCrop.current_price_inr}</div>
        <div className="text-white/75">{mandiName}</div>
      </div>
    </div>
  );

  return (
    <div className="results3d-root relative w-full h-[380px] sm:h-[430px] rounded-2xl overflow-hidden border border-emerald-400/35 bg-[#031109] text-white shadow-xl">
      {/* Top Crop Switcher + Camera Focus Controls */}
      <div className="absolute top-3 left-3 right-3 z-20 flex items-center justify-between flex-wrap gap-2 pointer-events-none">
        <div className="liquid-glass rounded-full p-0.5 flex items-center flex-wrap gap-1 pointer-events-auto">
          {safeCrops.slice(0, 4).map((c, idx) => (
            <button
              key={c.display_name}
              type="button"
              onClick={() => setSelectedIdx(idx)}
              className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition cursor-pointer ${
                selectedIdx === idx ? 'bg-leaf text-black' : 'text-white/80 hover:text-white'
              }`}
            >
              {c.display_name}
            </button>
          ))}
        </div>

        <div className="liquid-glass rounded-full p-0.5 flex items-center gap-1 pointer-events-auto">
          {[
            { id: 'all', label: 'All View' },
            { id: 'market', label: 'Price Towers' },
            { id: 'ai', label: 'AI Core' },
          ].map((b) => (
            <button
              key={b.id}
              type="button"
              onClick={() => setFocus(b.id as MarketCameraFocus)}
              className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition cursor-pointer ${
                focus === b.id ? 'bg-leaf text-black' : 'text-white/80 hover:text-white'
              }`}
            >
              {b.label}
            </button>
          ))}
        </div>
      </div>

      {/* Right Holographic AI Agent Card (shown cleanly in All View / AI Core) */}
      {focus !== 'market' && (
        <div className="hidden md:block absolute top-14 right-3 z-20 w-[265px] xl:w-[320px] pointer-events-auto">
          <div className="liquid-glass-strong rounded-2xl p-3.5 space-y-2.5 text-[11px] border border-emerald-400/35">
            <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2">
              <div className="font-bold text-white">🤖 AI Crop &amp; Market Verification Agent</div>
              <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-emerald-500/20 text-leaf border border-leaf/40 shrink-0">
                {llmStatus.connected ? llmStatus.provider_name : 'Verification Ready'}
              </span>
            </div>
            <p className="text-[11px] leading-relaxed text-white/90 line-clamp-3">
              {llmStatus.greeting ||
                'Namaskara! I am your AI Agronomic & Market Verification Agent. Ask me to verify recommended crops, analyze 30-day Mandi market price trends, or upload a photo of your field, soil card, or crop leaf.'}
            </p>
            {(onQuickChip || onChooseUpload || onPrint) && (
              <div className="flex items-center flex-wrap gap-1.5 pt-1">
                {onQuickChip && (
                  <button
                    type="button"
                    onClick={() => onQuickChip('Verify 1-month price trend & best selling time')}
                    className="px-2 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-white/90 text-[10px] border border-white/15 cursor-pointer"
                  >
                    Verify 30d Trend
                  </button>
                )}
                {onChooseUpload && (
                  <button
                    type="button"
                    onClick={onChooseUpload}
                    className="px-2 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-amber-300 text-[10px] border border-white/15 cursor-pointer"
                  >
                    Upload Photo/Doc
                  </button>
                )}
                {onPrint && (
                  <button
                    type="button"
                    onClick={onPrint}
                    className="px-2 py-1 rounded-lg bg-leaf text-black font-bold text-[10px] cursor-pointer"
                  >
                    Print Advisory
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 3D Canvas */}
      <div className="w-full h-full">
        {webgl ? (
          <MarketErrorBoundary fallback={fallback2D}>
            <Suspense
              fallback={
                <div className="w-full h-full flex items-center justify-center text-xs text-white/75">
                  Loading 3D Market &amp; AI Core...
                </div>
              }
            >
              <LazyMarketVerify3DScene
                crop={activeCrop}
                mandiName={mandiName}
                focus={focus}
                reducedMotion={reducedMotion}
              />
            </Suspense>
          </MarketErrorBoundary>
        ) : (
          fallback2D
        )}
      </div>

      {/* Lower-Left Step Tag */}
      <div className="absolute bottom-3 left-3 right-3 z-20 flex items-center justify-between gap-2 pointer-events-none">
        <div className="liquid-glass rounded-full px-3 py-1 text-[11px] font-semibold text-white/95 truncate">
          <span className="text-leaf font-bold">STEP 7 OF 7</span> &middot; Market &amp; Verification &middot; 30-day Mandi prices &middot; AI verification agent
        </div>
        <div className="hidden sm:block liquid-glass rounded-full px-3 py-1 text-[10px] text-white/70">
          Drag to orbit &middot; Scroll to zoom
        </div>
      </div>
    </div>
  );
};

export default MarketVerify3DView;
