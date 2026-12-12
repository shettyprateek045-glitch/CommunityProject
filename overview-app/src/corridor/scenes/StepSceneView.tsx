import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import rough from 'roughjs';
import { ArrowLeft } from 'lucide-react';
import type { AgroBridgeState } from '../types';

const LazyLocationBackdrop = lazy(() =>
  import('./StepBackdrops').then((m) => ({ default: m.LocationBackdrop }))
);
const LazyWeatherBackdrop = lazy(() =>
  import('./StepBackdrops').then((m) => ({ default: m.WeatherBackdrop }))
);
const LazySoilBackdrop = lazy(() =>
  import('./StepBackdrops').then((m) => ({ default: m.SoilBackdrop }))
);
const LazyFertilizerBackdrop = lazy(() =>
  import('./StepBackdrops').then((m) => ({ default: m.FertilizerBackdrop }))
);
const LazyFarmBackdrop = lazy(() =>
  import('./StepBackdrops').then((m) => ({ default: m.FarmProfileBackdrop }))
);
const LazyRotationBackdrop = lazy(() =>
  import('./StepBackdrops').then((m) => ({ default: m.RotationBackdrop }))
);
const LazyMarketBackdrop = lazy(() =>
  import('./StepBackdrops').then((m) => ({ default: m.MarketBackdrop }))
);

interface StepSceneViewProps {
  doorId: number; // 1..9 for steps, 10 for Tools
  title: string;
  lampNight: boolean;
  bridgeState: AgroBridgeState;
}

interface HangingCardItem {
  id: string;
  badge: string;
  title: string;
  subtitle: string;
  scrollTarget?: string;
  cropSelect?: string;
}

const SketchHorizonAndSky: React.FC<{ lampNight: boolean }> = ({ lampNight }) => {
  const stroke = lampNight ? '#A8A29E' : '#2B2B2B';
  const fillCloud = lampNight ? '#292524' : '#FAF8F0';
  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
      <motion.svg
        animate={{ x: [-18, 28, -18] }}
        transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute left-[6%] top-14 w-44 h-24 opacity-65"
        viewBox="0 0 200 100"
        fill="none"
      >
        <path
          d="M35 72 H158 C172 72 180 62 178 50 C176 38 164 32 152 34 C146 18 128 12 112 20 C100 10 78 12 70 28 C54 26 38 34 36 48 C24 50 22 68 35 72 Z"
          fill={fillCloud}
          stroke={stroke}
          strokeWidth="2.5"
        />
      </motion.svg>
      <motion.svg
        animate={{ x: [22, -26, 22] }}
        transition={{ duration: 22, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute right-[10%] top-16 w-52 h-24 opacity-55"
        viewBox="0 0 200 100"
        fill="none"
      >
        <path
          d="M35 72 H158 C172 72 180 62 178 50 C176 38 164 32 152 34 C146 18 128 12 112 20 C100 10 78 12 70 28 C54 26 38 34 36 48 C24 50 22 68 35 72 Z"
          fill={fillCloud}
          stroke={stroke}
          strokeWidth="2.2"
        />
      </motion.svg>

      {/* Bottom Hand-Drawn Fence & Countryside Horizon */}
      <svg
        className="absolute bottom-0 left-0 w-full h-36 opacity-35"
        viewBox="0 0 1200 150"
        preserveAspectRatio="none"
        fill="none"
      >
        <path
          d="M0 110 Q180 75 360 105 T720 98 T1060 108 L1200 95 L1200 150 L0 150 Z"
          fill={lampNight ? '#262320' : '#EAE4D3'}
          stroke={stroke}
          strokeWidth="1.5"
        />
        <line x1="0" y1="92" x2="1200" y2="88" stroke={stroke} strokeWidth="2.5" />
        <line x1="0" y1="124" x2="1200" y2="122" stroke={stroke} strokeWidth="2.5" />
        {Array.from({ length: 34 }).map((_, i) => {
          const x = i * 36 + 10;
          return (
            <g key={i}>
              <rect
                x={x}
                y="74"
                width="16"
                height="76"
                fill={lampNight ? '#1D1B18' : '#F4F1E6'}
                stroke={stroke}
                strokeWidth="1.8"
              />
              <line x1={x + 5} y1="80" x2={x + 5} y2="144" stroke={stroke} strokeWidth="0.8" />
              <line x1={x + 11} y1="84" x2={x + 11} y2="140" stroke={stroke} strokeWidth="0.7" />
            </g>
          );
        })}
      </svg>
    </div>
  );
};

const RoughPaperFrame: React.FC<{ lampNight: boolean; children: React.ReactNode }> = ({
  lampNight,
  children,
}) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const draw = () => {
      if (!svgRef.current || !boxRef.current) return;
      const w = boxRef.current.clientWidth;
      const h = boxRef.current.clientHeight;
      if (w < 20 || h < 20) return;
      const svg = svgRef.current;
      while (svg.firstChild) svg.removeChild(svg.firstChild);
      svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
      const rc = rough.svg(svg);
      const rect = rc.rectangle(4, 4, w - 8, h - 8, {
        stroke: lampNight ? '#D6D3D1' : '#2B2B2B',
        strokeWidth: 2.3,
        roughness: 1.6,
        bowing: 1.4,
      });
      svg.appendChild(rect);
    };

    draw();
    const ro = new ResizeObserver(draw);
    if (boxRef.current) ro.observe(boxRef.current);
    return () => ro.disconnect();
  }, [lampNight]);

  return (
    <motion.div
      ref={boxRef}
      initial={{ opacity: 0, y: 14, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.35, ease: 'easeOut' }}
      className={`relative rounded-2xl p-4 sm:p-6 shadow-xl transition-colors ${
        lampNight ? 'bg-[#262320]/95 text-[#F4F1E6]' : 'bg-[#FAF8F0]/95 text-[#12261A]'
      }`}
    >
      <span className="hidden sm:block absolute -top-4 left-12 w-4 h-7 rounded-xs bg-[#D6D3C4] border-2 border-[#2B2B2B] z-30 shadow-xs" />
      <span className="hidden sm:block absolute -top-4 right-12 w-4 h-7 rounded-xs bg-[#D6D3C4] border-2 border-[#2B2B2B] z-30 shadow-xs" />
      <svg
        ref={svgRef}
        className="pointer-events-none absolute inset-0 w-full h-full z-10"
        style={{ filter: 'url(#corridor-pencil-wobble)' }}
      />
      <div className="relative z-20">{children}</div>
    </motion.div>
  );
};

export const StepSceneView: React.FC<StepSceneViewProps> = ({
  doorId,
  title,
  lampNight,
  bridgeState,
}) => {
  const slotRef = useRef<HTMLDivElement>(null);
  const isSinglePageDoor = doorId === 6 || doorId === 8;
  // Stage 1: null -> Show small hanging cards on the wire first; 'all' -> Single page directly for Doors 6 & 8
  const [activeMode, setActiveMode] = useState<'input' | 'output' | 'all' | null>(
    isSinglePageDoor ? 'all' : null
  );

  // Reset stage whenever entering a new door
  useEffect(() => {
    setActiveMode(doorId === 6 || doorId === 8 ? 'all' : null);
  }, [doorId]);

  useEffect(() => {
    if (doorId < 1 || doorId > 9) return;
    const panel = document.getElementById(`panel-step-${doorId}`);
    const originParent = document.getElementById('step-panels-container');
    const slot = slotRef.current;
    if (!panel || !slot) return;

    panel.classList.remove('hidden');
    slot.appendChild(panel);

    let tvStyledEl: HTMLElement | null = null;
    if (doorId === 7) {
      const checkTv = setInterval(() => {
        const mount3d = document.getElementById('results3d-stage-mount');
        if (mount3d && !mount3d.dataset.sketchTvApplied) {
          mount3d.dataset.sketchTvApplied = '1';
          mount3d.classList.add('sketch-tv-screen');
          tvStyledEl = mount3d;
          clearInterval(checkTv);
        }
      }, 250);
      setTimeout(() => clearInterval(checkTv), 6000);
    }

    return () => {
      if (tvStyledEl) {
        tvStyledEl.classList.remove('sketch-tv-screen');
        delete tvStyledEl.dataset.sketchTvApplied;
      }
      // Restore any split-hidden blocks before returning panel
      panel.querySelectorAll<HTMLElement>('[data-corridor-split-hidden]').forEach((el) => {
        el.style.display = '';
        delete el.dataset.corridorSplitHidden;
      });
      if (originParent && panel.parentElement === slot) {
        originParent.appendChild(panel);
      }
    };
  }, [doorId]);

  // Split #panel-step-X blocks cleanly into First Half (1 · Inputs) vs Second Half (2 · Output)
  useEffect(() => {
    if (doorId < 1 || doorId > 9) return;
    const panel = document.getElementById(`panel-step-${doorId}`);
    if (!panel) return;

    const applySplit = () => {
      // First clear any previous split hiding
      panel.querySelectorAll<HTMLElement>('[data-corridor-split-hidden]').forEach((el) => {
        el.style.display = '';
        delete el.dataset.corridorSplitHidden;
      });

      if (activeMode !== 'input' && activeMode !== 'output') return;

      // Find the container whose *visible* children represent the step's distinct cards/sections
      const getNonEmptyChildren = (el: Element) =>
        (Array.from(el.children) as HTMLElement[]).filter(
          (c) =>
            !c.classList.contains('hidden') &&
            !c.hasAttribute('hidden') &&
            ((c.textContent && c.textContent.trim().length > 0) || c.querySelector('canvas, input, select, table, svg'))
        );

      let blocks = getNonEmptyChildren(panel);
      // Drill down if wrapped in a single outer container (up to 2 levels, e.g. Step 1 wrapper -> search/earth card)
      for (let depth = 0; depth < 2 && blocks.length === 1; depth++) {
        const inner = getNonEmptyChildren(blocks[0]);
        if (inner.length >= 2) {
          blocks = inner;
          break;
        }
        if (inner.length === 1) blocks = inner;
      }
      if (blocks.length < 2) return;

      const splitIdx = blocks.length >= 3 ? Math.max(1, Math.floor(blocks.length / 2)) : 1;

      blocks.forEach((el, idx) => {
        const shouldHide =
          activeMode === 'input' ? idx >= splitIdx : idx < splitIdx;
        if (shouldHide) {
          el.dataset.corridorSplitHidden = '1';
          el.style.display = 'none';
        }
      });
    };

    applySplit();
    // Trigger resize so WebGL / Chart.js / Leaflet recalculate dimensions after un-hiding
    if (activeMode !== null) {
      try {
        window.dispatchEvent(new Event('resize'));
        setTimeout(() => window.dispatchEvent(new Event('resize')), 120);
      } catch {}
    }
    const mo = new MutationObserver(() => applySplit());
    mo.observe(panel, { childList: true, subtree: false });
    return () => {
      mo.disconnect();
      panel.querySelectorAll<HTMLElement>('[data-corridor-split-hidden]').forEach((el) => {
        el.style.display = '';
        delete el.dataset.corridorSplitHidden;
      });
    };
  }, [doorId, activeMode]);

  const renderBackdrop = () => {
    if (doorId === 1) return <LazyLocationBackdrop lampNight={lampNight} />;
    if (doorId === 2) return <LazyWeatherBackdrop lampNight={lampNight} />;
    if (doorId === 3) return <LazySoilBackdrop lampNight={lampNight} />;
    if (doorId === 4) return <LazyFertilizerBackdrop lampNight={lampNight} />;
    if (doorId === 5) return <LazyFarmBackdrop lampNight={lampNight} />;
    if (doorId === 6) return <LazyRotationBackdrop lampNight={lampNight} />;
    if (doorId === 8 || doorId === 7) return <LazyMarketBackdrop lampNight={lampNight} />;
    return <LazyLocationBackdrop lampNight={lampNight} />;
  };

  const triggerNavButton = (btnId: string) => {
    const btn = document.getElementById(btnId) as HTMLButtonElement | null;
    if (btn) btn.click();
  };

  const fc = bridgeState.farmContext || {};
  const topCrops = bridgeState.top3Crops || [];

  const hangingCards: HangingCardItem[] = useMemo(() => {
    if (doorId === 1) {
      return [
        {
          id: 'loc-in',
          badge: '1 · INPUT',
          title: '📍 Location & Coordinates',
          subtitle: `${fc.village || 'Village'}, ${fc.district || 'District'}`,
        },
        {
          id: 'loc-out',
          badge: '2 · OUTPUT',
          title: '🌍 3D Earth, Map & Mandis',
          subtitle: 'Open interactive map, GPS dive & nearby storage.',
        },
      ];
    }
    if (doorId === 2) {
      return [
        {
          id: 'w-in',
          badge: '1 · CLIMATE',
          title: '🌦️ Open-Meteo Telemetry',
          subtitle: `Annual Rainfall: ${fc.annualRainfallMm ?? 'Live Sync'} mm`,
        },
        {
          id: 'w-out',
          badge: '2 · OUTPUT',
          title: '💧 ET₀ Irrigation Output',
          subtitle: 'View live weather forecast & smart irrigation hours.',
        },
      ];
    }
    if (doorId === 3) {
      return [
        {
          id: 's-in',
          badge: '1 · SOIL INPUT',
          title: '🧪 Soil Photo & NPK',
          subtitle: `${fc.soil_type || 'Select Soil'} · N:${fc.soil_n ?? '-'} P:${fc.soil_p ?? '-'} K:${fc.soil_k ?? '-'}`,
        },
        {
          id: 's-out',
          badge: '2 · OUTPUT',
          title: '📋 SoilGrids & SHC Result',
          subtitle: 'Compare SoilGrids baseline & apply Soil Health Card.',
        },
      ];
    }
    if (doorId === 4) {
      return [
        {
          id: 'f-in',
          badge: '1 · INPUT',
          title: '⚖️ Plot Size & Target Crop',
          subtitle: `${Number(fc.land_acres || 2).toFixed(1)} Acres · ${fc.selectedCrop || 'Auto'}`,
        },
        {
          id: 'f-out',
          badge: '2 · OUTPUT',
          title: '🌾 50kg Bag Split Output',
          subtitle: 'Open Urea / DAP / MOP basal & split dosage schedule.',
        },
      ];
    }
    if (doorId === 5) {
      return [
        {
          id: 'fp-in',
          badge: '1 · INPUT',
          title: '🚜 Acreage, Budget & Water',
          subtitle: `${Number(fc.land_acres || 2).toFixed(1)} Ac · ₹${Number(fc.budget_inr || 65000).toLocaleString('en-IN')}`,
        },
        {
          id: 'fp-out',
          badge: '2 · OUTPUT',
          title: '💧 Irrigation & Profile Sync',
          subtitle: `System: ${fc.irrigation || 'drip'} — adjust sliders & continue.`,
        },
      ];
    }
    if (doorId === 6) {
      return [
        {
          id: 'rc-in',
          badge: '1 · INPUT',
          title: '🔄 Select Last Crop',
          subtitle: `Current: ${fc.previous_crop || 'Select crop'}`,
        },
        {
          id: 'rc-out',
          badge: '2 · OUTPUT',
          title: '🌾 3D Crop Rotation Wall',
          subtitle: 'Open all 10 crops & pathogen/nutrient carryover.',
        },
      ];
    }
    if (doorId === 7) {
      if (topCrops.length > 0) {
        return topCrops.slice(0, 3).map((c, idx) => {
          const cropName = c.crop || c.name || `Crop #${idx + 1}`;
          const profit = c.net_profit ?? c.profit_inr;
          const fit = typeof c.score === 'number' ? `${Math.round(c.score <= 1 ? c.score * 100 : c.score)}% fit` : 'Recommended';
          return {
            id: `res-${idx}`,
            badge: `#${idx + 1} · ${fit}`,
            title: cropName,
            subtitle: typeof profit === 'number' ? `Est. Net: ₹${Math.round(profit).toLocaleString('en-IN')}` : 'Click to inspect 3D Field TV & XAI',
            cropSelect: cropName,
          };
        });
      }
      return [
        {
          id: 'res-run',
          badge: '1 · ENGINE',
          title: '🌱 Multi-Objective Ranking',
          subtitle: 'Open Top-3 crops, feature importance & 3D Field TV.',
        },
      ];
    }
    if (doorId === 8) {
      return [
        {
          id: 'm-in',
          badge: '1 · PRICES',
          title: '📈 30-Day Mandi Comparison',
          subtitle: `Focus Crop: ${fc.selectedCrop || 'Top Recommendation'}`,
        },
        {
          id: 'm-out',
          badge: '2 · OUTPUT',
          title: '💰 Profit Delta & WhatsApp Card',
          subtitle: 'Open APMC price delta chart & 1-click farmer advisory.',
        },
      ];
    }
    return [
      {
        id: 'ai-in',
        badge: '1 · ASK AI',
        title: '🤖 Krishi Mitra Input',
        subtitle: 'Ask via text, voice, or document/photo upload.',
      },
      {
        id: 'ai-out',
        badge: '2 · OUTPUT',
        title: '✅ Feasibility Verification',
        subtitle: 'Open live Groq GPT-OSS crop & market verification.',
      },
    ];
  }, [doorId, fc, topCrops]);

  const openCardOutput = (card: HangingCardItem) => {
    const isOutputCard = card.id.includes('-out') || card.id.startsWith('res-');
    setActiveMode(isOutputCard ? 'output' : 'input');
    if (card.cropSelect) {
      setTimeout(() => {
        const el = document.querySelector(
          `#panel-step-7 [data-crop="${card.cropSelect}"], #panel-step-7 .crop-card`
        ) as HTMLElement | null;
        if (el) el.click();
      }, 120);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.97 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.97 }}
      transition={{ duration: 0.28 }}
      className="relative w-full min-h-full pb-20 pt-2"
    >
      <SketchHorizonAndSky lampNight={lampNight} />
      <Suspense fallback={null}>{renderBackdrop()}</Suspense>

      {/* Top Hanging Wire stretched across the room */}
      <div className="relative z-20 w-full pointer-events-none -mb-2">
        <svg className="w-full h-6" viewBox="0 0 1200 24" preserveAspectRatio="none">
          <path
            d="M0 6 Q600 22 1200 6"
            stroke={lampNight ? '#D6D3D1' : '#2B2B2B'}
            strokeWidth="2.2"
            fill="none"
          />
        </svg>
      </div>

      <div className="relative z-20 max-w-6xl mx-auto px-3 sm:px-6">
        {/* Scene Header */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
          <div>
            <span
              className="inline-block px-3 py-0.5 rounded-full text-xs font-bold tracking-wide bg-[#A3E635] text-[#12261A] border border-[#2B2B2B]"
              style={{ fontFamily: '"Patrick Hand", sans-serif' }}
            >
              {doorId === 10 ? 'DOOR 10 · ADVANCED TOOLS' : `STEP ${doorId} OF 9`}
            </span>
            <h2
              className={`text-2xl sm:text-3xl mt-1 ${lampNight ? 'text-[#F4F1E6]' : 'text-[#2B2B2B]'}`}
              style={{ fontFamily: '"Caveat Brush", cursive' }}
            >
              {title}
            </h2>
          </div>

          {doorId <= 9 && !isSinglePageDoor && activeMode !== null && (
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setActiveMode('input')}
                className={`px-3 py-1 rounded-full border-2 border-[#2B2B2B] text-xs font-bold cursor-pointer ${
                  activeMode === 'input' ? 'bg-[#A3E635] text-[#12261A]' : 'bg-[#FAF8F0] text-[#12261A]'
                }`}
                style={{ fontFamily: '"Patrick Hand", sans-serif' }}
              >
                1 · Inputs
              </button>
              <button
                type="button"
                onClick={() => setActiveMode('output')}
                className={`px-3 py-1 rounded-full border-2 border-[#2B2B2B] text-xs font-bold cursor-pointer ${
                  activeMode === 'output' ? 'bg-[#A3E635] text-[#12261A]' : 'bg-[#FAF8F0] text-[#12261A]'
                }`}
                style={{ fontFamily: '"Patrick Hand", sans-serif' }}
              >
                2 · Output
              </button>
              <button
                type="button"
                onClick={() => setActiveMode('all')}
                className={`px-3 py-1 rounded-full border-2 border-[#2B2B2B] text-xs font-bold cursor-pointer ${
                  activeMode === 'all' ? 'bg-[#A3E635] text-[#12261A]' : 'bg-[#FAF8F0] text-[#12261A]'
                }`}
                style={{ fontFamily: '"Patrick Hand", sans-serif' }}
              >
                All
              </button>
              <button
                type="button"
                onClick={() => setActiveMode(null)}
                className="px-3.5 py-1 rounded-full border-2 border-[#2B2B2B] bg-white hover:bg-[#F4F1E6] text-[#12261A] text-xs font-bold flex items-center gap-1 shadow-sm cursor-pointer"
                style={{ fontFamily: '"Patrick Hand", sans-serif' }}
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Wire Cards</span>
              </button>
            </div>
          )}
        </div>

        {/* STAGE 1 (Door 1-9 initial view): Small Hanging Cards on the Wire FIRST */}
        <AnimatePresence mode="wait">
          {doorId <= 9 && activeMode === null && (
            <motion.div
              key="wire-cards"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              className="py-6"
            >
              <div
                className={`grid gap-6 mx-auto ${
                  hangingCards.length === 3
                    ? 'grid-cols-1 sm:grid-cols-3 max-w-4xl'
                    : hangingCards.length === 1
                    ? 'grid-cols-1 max-w-md'
                    : 'grid-cols-1 sm:grid-cols-2 max-w-3xl'
                }`}
              >
                {hangingCards.map((card, idx) => (
                  <motion.button
                    key={card.id}
                    type="button"
                    animate={{
                      rotate: [
                        idx % 2 === 0 ? -1.2 : 1.2,
                        idx % 2 === 0 ? 1.2 : -1.2,
                        idx % 2 === 0 ? -1.2 : 1.2,
                      ],
                    }}
                    transition={{ duration: 4.5 + idx * 0.6, repeat: Infinity, ease: 'easeInOut' }}
                    whileHover={{ scale: 1.03, rotate: 0 }}
                    onClick={() => openCardOutput(card)}
                    style={{ transformOrigin: 'top center' }}
                    className="relative p-6 rounded-xl border-2 border-[#2B2B2B] bg-[#FAF8F0] hover:bg-white text-left shadow-lg cursor-pointer flex flex-col justify-between gap-4 text-[#12261A] min-h-[200px]"
                  >
                    <span className="absolute -top-4 left-1/2 -translate-x-1/2 w-4 h-7 rounded-xs bg-[#D6D3C4] border-2 border-[#2B2B2B]" />
                    <div>
                      <span className="inline-block text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#A3E635] text-[#12261A] border border-[#2B2B2B]">
                        {card.badge}
                      </span>
                      <div
                        className="text-2xl font-bold text-[#166534] mt-3"
                        style={{ fontFamily: '"Caveat Brush", cursive' }}
                      >
                        {card.title}
                      </div>
                      <p
                        className="text-sm text-[#55705E] mt-1.5"
                        style={{ fontFamily: '"Patrick Hand", sans-serif' }}
                      >
                        {card.subtitle}
                      </p>
                    </div>
                    <span className="text-xs font-bold text-[#166534] underline">
                      Open Full Output →
                    </span>
                  </motion.button>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* STAGE 2 (Focused Input OR Output Sheet): Keep live slot mounted so charts/3D stay initialized */}
        {doorId <= 9 && (
          <div className={activeMode !== null ? 'block' : 'hidden'}>
            <RoughPaperFrame lampNight={lampNight}>
              <div
                ref={slotRef}
                className={`corridor-step-slot ${
                  activeMode === 'input'
                    ? 'corridor-mode-input'
                    : activeMode === 'output'
                    ? 'corridor-mode-output'
                    : ''
                }`}
              />
            </RoughPaperFrame>
          </div>
        )}

        {/* Door 10: All Top-Nav Tools + Model Card & Test Cases Hanging Cards on the Wire */}
        {doorId === 10 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 pt-4">
            {[
              {
                btnId: 'btn-open-leaf-scanner',
                title: 'Leaf Scanner',
                desc: 'YOLOv11 foliar disease inspection & treatment guidance.',
                icon: '🌿',
                badge: 'PROPOSED',
              },
              {
                btnId: 'btn-schemes',
                title: 'Govt Schemes',
                desc: 'State-aware subsidies (PM-KISAN, PMFBY, Raitha Siri, SHC).',
                icon: '🏛️',
                badge: 'PROPOSED',
              },
              {
                btnId: 'btn-history',
                title: 'History',
                desc: 'Filter, compare, and inspect saved farm runs.',
                icon: '📜',
                badge: 'PROPOSED',
              },
              {
                btnId: 'btn-toggle-expert-mode',
                title: 'ML Sandbox',
                desc: 'Adjust N-P-K, weather & market sliders to compare outcomes.',
                icon: '🔬',
                badge: 'CORE',
              },
              {
                href: '/model-card',
                title: 'ML Model Card',
                desc: 'Dataset metrics, 5-fold CV, macro-F1, confusion matrix & baseline.',
                icon: '📊',
                badge: 'CORE',
              },
              {
                href: '/test-cases',
                title: '10 Test Cases',
                desc: '10 realistic agronomic benchmark scenarios runnable in 1 click.',
                icon: '🧪',
                badge: 'CORE',
              },
            ].map((tool, idx) => (
              <motion.button
                key={tool.title}
                type="button"
                animate={{
                  rotate: [idx % 2 === 0 ? -1 : 1, idx % 2 === 0 ? 1 : -1, idx % 2 === 0 ? -1 : 1],
                }}
                transition={{ duration: 4.5 + idx * 0.5, repeat: Infinity, ease: 'easeInOut' }}
                whileHover={{ scale: 1.03, rotate: 0 }}
                onClick={() => {
                  if (tool.href) {
                    window.location.href = tool.href;
                  } else if (tool.btnId) {
                    triggerNavButton(tool.btnId);
                  }
                }}
                style={{ transformOrigin: 'top center' }}
                className="relative p-5 rounded-xl border-2 border-[#2B2B2B] bg-[#FAF8F0] hover:bg-white text-left shadow-lg cursor-pointer flex flex-col justify-between gap-3 text-[#12261A] min-h-[190px]"
              >
                <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 w-4 h-6 rounded-xs bg-[#D6D3C4] border-2 border-[#2B2B2B]" />
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-2xl">{tool.icon}</span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#A3E635] text-[#12261A] border border-[#2B2B2B]">
                      {tool.badge}
                    </span>
                  </div>
                  <div
                    className="text-2xl font-bold text-[#166534]"
                    style={{ fontFamily: '"Caveat Brush", cursive' }}
                  >
                    {tool.title}
                  </div>
                  <p
                    className="text-sm text-[#55705E] mt-1"
                    style={{ fontFamily: '"Patrick Hand", sans-serif' }}
                  >
                    {tool.desc}
                  </p>
                </div>
                <span className="text-xs font-bold text-[#166534] underline">
                  {tool.href ? 'Open Page →' : 'Open Tool →'}
                </span>
              </motion.button>
            ))}
          </div>
        )}
      </div>
    </motion.div>
  );
};

export default StepSceneView;
