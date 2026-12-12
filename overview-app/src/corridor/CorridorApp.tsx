import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Lightbulb,
  Lock,
  Menu,
  Volume2,
  VolumeX,
  Zap,
  LayoutGrid,
  X,
} from 'lucide-react';
import type { AgroBridgeState, CorridorDoorMeta, CorridorProgress } from './types';
import { detectWebGLSupport, loadCorridorProgress, saveCorridorProgress } from './types';

const LazyCorridor3D = lazy(() => import('./Corridor3D'));
const LazyStepSceneView = lazy(() => import('./scenes/StepSceneView'));

declare global {
  interface Window {
    __agroCorridorBridge?: {
      getState: () => AgroBridgeState;
      navigateToStep: (step: number) => void;
    };
  }
}

const DEFAULT_TITLES = [
  '1. Location',
  '2. Weather',
  '3. Soil Analysis',
  '4. Fertilizer Plan',
  '5. Farm Profile',
  '6. Last Crop',
  '7. Recommendations',
  '8. Market Prices',
  '9. AI Crop & Market Verification',
];

function getBridgeState(): AgroBridgeState {
  if (window.__agroCorridorBridge) {
    return window.__agroCorridorBridge.getState();
  }
  return {
    currentStep: 1,
    currentLang: 'en',
    isPerformanceMode: true,
    stepTitles: DEFAULT_TITLES,
    completeness: { pct: 0, doneCount: 0, total: 5, nextMissingStep: 1 },
    farmContext: {},
    top3Crops: [],
    selectedCrop: '',
  };
}

function playSoftPaperChime(enabled: boolean, freq = 520) {
  if (!enabled) return;
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(0.04, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.16);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.17);
  } catch {
    // ignore audio block
  }
}

export const CorridorApp: React.FC = () => {
  const [bridge, setBridge] = useState<AgroBridgeState>(() => getBridgeState());
  const [progress, setProgress] = useState<CorridorProgress>(() => {
    const saved = loadCorridorProgress();
    const hasWebGL = detectWebGLSupport();
    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!hasWebGL || reducedMotion) {
      return { ...saved, simpleView: true };
    }
    return saved;
  });

  // null = standing in 3D corridor; 1..9 = inside Step Scene; 10 = Advanced Tools Scene
  const [activeDoorId, setActiveDoorId] = useState<number | null>(null);
  const [focusDoorId, setFocusDoorId] = useState<number | null>(null);
  const [openingDoorId, setOpeningDoorId] = useState<number | null>(null);
  const [targetZ, setTargetZ] = useState<number>(0.5);
  const [soundOn, setSoundOn] = useState<boolean>(false); // off by default
  const [menuOpen, setMenuOpen] = useState<boolean>(false);
  const openTimerRef = useRef<number | null>(null);

  // Sync with app.js state changes
  useEffect(() => {
    const onSync = () => setBridge(getBridgeState());
    onSync();
    window.addEventListener('agro-state-change', onSync);
    const poll = window.setInterval(onSync, 900);
    return () => {
      window.removeEventListener('agro-state-change', onSync);
      window.clearInterval(poll);
    };
  }, []);

  // Toggle original #app visibility vs Corridor mode
  useEffect(() => {
    const appEl = document.getElementById('app');
    if (!appEl) return;
    if (progress.simpleView) {
      appEl.classList.remove('corridor-hidden-shell');
      document.body.classList.remove('corridor-active-body');
    } else {
      appEl.classList.add('corridor-hidden-shell');
      document.body.classList.add('corridor-active-body');
    }
  }, [progress.simpleView]);

  // Save progress whenever it changes
  useEffect(() => {
    saveCorridorProgress(progress);
  }, [progress]);

  // Build 9 step doors + 1 tools door at the end
  const doors: CorridorDoorMeta[] = useMemo(() => {
    const titles = bridge.stepTitles?.length === 9 ? bridge.stepTitles : DEFAULT_TITLES;
    const stepDoors: CorridorDoorMeta[] = DEFAULT_TITLES.map((fallback, idx) => {
      const id = idx + 1;
      const raw = titles[idx];
      const title = raw && String(raw).trim() ? String(raw).trim() : fallback;
      return {
        id,
        kind: 'step',
        title,
        side: idx % 2 === 0 ? 'left' : 'right',
        zPos: -4 - idx * 5,
      };
    });
    const toolsTitle =
      bridge.currentLang === 'kn'
        ? 'ಸುಧಾರಿತ ಸಾಧನಗಳು (Tools)'
        : bridge.currentLang === 'hi'
        ? 'उन्नत उपकरण (Tools)'
        : 'Advanced Tools';
    stepDoors.push({
      id: 10,
      kind: 'tools',
      title: toolsTitle,
      side: 'end',
      zPos: -49,
    });
    return stepDoors;
  }, [bridge.stepTitles, bridge.currentLang]);

  const markDoorCompletedAndUnlockNext = useCallback((doorId: number) => {
    if (doorId < 1 || doorId > 9) return;
    setProgress((prev) => {
      const completed = prev.completedSteps.includes(doorId)
        ? prev.completedSteps
        : [...prev.completedSteps, doorId];
      const nextUnlock = Math.max(prev.unlockedUpTo, Math.min(10, doorId + 1));
      return {
        ...prev,
        completedSteps: completed,
        unlockedUpTo: nextUnlock,
      };
    });
  }, []);

  const walkToDoor = useCallback(
    (door: CorridorDoorMeta) => {
      playSoftPaperChime(soundOn, 480);
      setFocusDoorId(door.id);
      setTargetZ(door.side === 'end' ? door.zPos + 4.0 : door.zPos + 2.4);
    },
    [soundOn]
  );

  const openDoor = useCallback(
    (door: CorridorDoorMeta) => {
      const isLocked = door.kind === 'step' && door.id > progress.unlockedUpTo;
      if (isLocked) {
        playSoftPaperChime(soundOn, 240);
        return;
      }

      playSoftPaperChime(soundOn, 560);
      setMenuOpen(false);
      setFocusDoorId(null);
      setTargetZ(door.side === 'end' ? door.zPos + 4 : door.zPos + 2.5);
      setOpeningDoorId(door.id);

      if (openTimerRef.current) window.clearTimeout(openTimerRef.current);
      const delayMs = bridge.isPerformanceMode ? 240 : 620;
      openTimerRef.current = window.setTimeout(() => {
        setOpeningDoorId(null);
        setActiveDoorId(door.id);
        setProgress((prev) => ({ ...prev, lastVisitedDoor: door.id }));
        if (door.kind === 'step' && window.__agroCorridorBridge) {
          window.__agroCorridorBridge.navigateToStep(door.id);
        }
      }, delayMs);
    },
    [progress.unlockedUpTo, soundOn, bridge.isPerformanceMode]
  );

  // Sync when Prev/Next clicked inside step
  const handleStepNav = (dir: -1 | 1) => {
    if (activeDoorId === null) return;
    if (dir === 1 && activeDoorId <= 9) {
      markDoorCompletedAndUnlockNext(activeDoorId);
    }
    const nextId = activeDoorId + dir;
    if (nextId < 1) {
      setActiveDoorId(null);
      return;
    }
    if (nextId > 10) return;

    const btn = document.getElementById(dir === 1 ? 'btn-step-next' : 'btn-step-prev');
    if (btn && activeDoorId <= 9 && nextId <= 9) {
      btn.click();
    } else if (nextId <= 9 && window.__agroCorridorBridge) {
      window.__agroCorridorBridge.navigateToStep(nextId);
    }
    setActiveDoorId(nextId);
    setProgress((prev) => ({
      ...prev,
      unlockedUpTo: Math.max(prev.unlockedUpTo, nextId),
      lastVisitedDoor: nextId,
    }));
    playSoftPaperChime(soundOn, dir === 1 ? 640 : 440);
  };

  const handleWheelWalk = useCallback((deltaY: number) => {
    setFocusDoorId(null);
    setTargetZ((z) => {
      const next = z - deltaY * 0.015;
      return Math.max(-45.5, Math.min(1.5, next));
    });
  }, []);

  // Keyboard walk in corridor
  useEffect(() => {
    if (progress.simpleView || activeDoorId !== null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        setFocusDoorId(null);
        setTargetZ((z) => Math.max(-45.5, z - 2.6));
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        setFocusDoorId(null);
        setTargetZ((z) => Math.min(1.5, z + 2.6));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [progress.simpleView, activeDoorId]);

  const activeDoor = useMemo(
    () => doors.find((d) => d.id === activeDoorId) || null,
    [doors, activeDoorId]
  );

  const toggleLanguage = (lang: 'en' | 'kn' | 'hi') => {
    const btn = document.getElementById(`lang-${lang}`);
    if (btn) btn.click();
  };

  const toggleFastMode = () => {
    const btn = document.getElementById('btn-toggle-perf');
    if (btn) btn.click();
  };

  const toggleSimpleView = () => {
    setActiveDoorId(null);
    setProgress((prev) => ({ ...prev, simpleView: !prev.simpleView }));
  };

  if (progress.simpleView) {
    return (
      <div className="fixed bottom-4 left-4" style={{ zIndex: 90 }}>
        <button
          type="button"
          onClick={toggleSimpleView}
          className="px-4 py-2 rounded-full bg-[#166534] hover:bg-[#14532D] text-white font-bold text-xs shadow-lg border-2 border-[#A3E635] flex items-center gap-2 cursor-pointer"
          title="Switch to Hand-Drawn 3D Corridor View"
        >
          <LayoutGrid className="w-4 h-4 text-[#A3E635]" />
          <span>3D Corridor View</span>
        </button>
      </div>
    );
  }

  return (
    <div
      style={{ zIndex: 70 }}
      className={`fixed inset-0 flex flex-col overflow-hidden transition-colors duration-300 ${
        progress.lampNight ? 'bg-[#1B1917] text-[#F4F1E6]' : 'bg-[#F4F1E6] text-[#2B2B2B]'
      }`}
    >
      {/* SVG Displacement Filter for Hand-Drawn Pencil Wobble */}
      <svg className="hidden" aria-hidden="true">
        <defs>
          <filter id="corridor-pencil-wobble">
            <feTurbulence type="fractalNoise" baseFrequency="0.025" numOctaves="2" result="noise" />
            <feDisplacementMap in="SourceGraphic" in2="noise" scale="2.2" xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </defs>
      </svg>

      {/* Top HUD Bar */}
      <header
        className={`relative z-40 flex flex-wrap items-center justify-between gap-1.5 sm:gap-2 px-2.5 sm:px-5 py-2 border-b-2 ${
          progress.lampNight
            ? 'bg-[#262320]/95 border-[#44403C]'
            : 'bg-[#F4F1E6]/95 border-[#2B2B2B]/20'
        } backdrop-blur-sm`}
      >
        {/* Top-Left: Back Arrow to Corridor (or Brand in Corridor) */}
        <div className="flex items-center gap-2">
          {activeDoorId !== null ? (
            <button
              type="button"
              onClick={() => {
                if (activeDoorId <= 9) markDoorCompletedAndUnlockNext(activeDoorId);
                setActiveDoorId(null);
                playSoftPaperChime(soundOn, 420);
              }}
              className="px-3.5 py-1.5 rounded-full bg-[#166534] hover:bg-[#14532D] text-white text-xs sm:text-sm font-bold flex items-center gap-1.5 shadow-sm cursor-pointer"
              aria-label="Back to 3D corridor"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Corridor</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <span className="w-8 h-8 rounded-full bg-[#166534] text-[#A3E635] flex items-center justify-center font-black text-sm border border-[#2B2B2B]">
                🌱
              </span>
              <span
                className="text-lg sm:text-xl font-bold tracking-wide"
                style={{ fontFamily: '"Caveat Brush", cursive' }}
              >
                AgroProfit Corridor
              </span>
            </div>
          )}

          {/* Completion % Pill */}
          <span
            className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-[#A3E635] text-[#12261A] border border-[#2B2B2B]"
            style={{ fontFamily: '"Patrick Hand", sans-serif' }}
          >
            {bridge.completeness?.pct ?? 0}% Complete
          </span>
        </div>

        {/* Center Controls: Language + Fast Mode + Prev/Next when inside scene */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {activeDoorId !== null && (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => handleStepNav(-1)}
                className="px-2.5 py-1 rounded-full border border-[#2B2B2B] bg-white text-[#12261A] text-xs font-bold cursor-pointer hover:bg-[#F4F1E6] flex items-center gap-1"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Prev</span>
              </button>
              <button
                type="button"
                onClick={() => handleStepNav(1)}
                disabled={activeDoorId >= 10}
                className="px-3 py-1 rounded-full bg-[#166534] hover:bg-[#14532D] disabled:opacity-40 text-white text-xs font-bold cursor-pointer flex items-center gap-1"
              >
                <span className="hidden sm:inline">Next</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Fast Mode Toggle */}
          <button
            type="button"
            onClick={toggleFastMode}
            className={`px-2.5 py-1 rounded-full text-xs font-bold border border-[#2B2B2B] flex items-center gap-1 cursor-pointer ${
              bridge.isPerformanceMode
                ? 'bg-[#A3E635] text-[#12261A]'
                : 'bg-white text-[#12261A]'
            }`}
            title="Toggle Fast Mode"
          >
            <Zap className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">{bridge.isPerformanceMode ? 'Fast ON' : 'Fast'}</span>
          </button>

          {/* EN / ಕನ್ನಡ / हिंदी */}
          <div className="inline-flex rounded-full bg-white border border-[#2B2B2B] p-0.5 text-[11px] font-bold text-[#12261A]">
            {(['en', 'kn', 'hi'] as const).map((lng) => (
              <button
                key={lng}
                type="button"
                onClick={() => toggleLanguage(lng)}
                className={`px-2 py-0.5 rounded-full cursor-pointer transition ${
                  bridge.currentLang === lng
                    ? 'bg-[#166534] text-white'
                    : 'hover:bg-[#F4F1E6]'
                }`}
              >
                {lng === 'en' ? 'EN' : lng === 'kn' ? 'ಕನ್ನಡ' : 'हिंदी'}
              </button>
            ))}
          </div>
        </div>

        {/* Top-Right Icons: Menu (Doors), Sound, Lightbulb, Simple View */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setProgress((p) => ({ ...p, lampNight: !p.lampNight }))}
            className={`p-2 rounded-full border border-[#2B2B2B] cursor-pointer transition ${
              progress.lampNight ? 'bg-[#FBBF24] text-[#12261A]' : 'bg-white text-[#12261A]'
            }`}
            title="Toggle Day / Lamp-Night Mode"
            aria-label="Toggle day or lamp-night mode"
          >
            <Lightbulb className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setSoundOn((s) => !s)}
            className="p-2 rounded-full border border-[#2B2B2B] bg-white text-[#12261A] cursor-pointer"
            title={soundOn ? 'Mute ambient chime' : 'Enable gentle chime (off by default)'}
            aria-label="Toggle sound"
          >
            {soundOn ? <Volume2 className="w-4 h-4 text-[#166534]" /> : <VolumeX className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            className="p-2 rounded-full border border-[#2B2B2B] bg-white text-[#12261A] cursor-pointer"
            title="List of Doors"
            aria-label="Open doors menu"
          >
            <Menu className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={toggleSimpleView}
            className="px-2.5 py-1.5 rounded-full border border-[#2B2B2B] bg-white hover:bg-[#F4F1E6] text-[#12261A] text-xs font-bold cursor-pointer inline-flex items-center gap-1"
            title="Switch to original Simple View"
          >
            <span>Simple view</span>
          </button>
        </div>
      </header>

      {/* Main Viewport: Either 3D Corridor OR Active Step Scene */}
      <div className="relative flex-1 overflow-y-auto overflow-x-hidden">
        {activeDoor === null ? (
          <>
            <Suspense
              fallback={
                <div className="w-full h-full flex items-center justify-center text-lg font-bold">
                  Sketching corridor...
                </div>
              }
            >
              <LazyCorridor3D
                doors={doors}
                completedSteps={progress.completedSteps}
                unlockedUpTo={progress.unlockedUpTo}
                activeDoorId={activeDoorId}
                focusDoorId={focusDoorId}
                openingDoorId={openingDoorId}
                targetZ={targetZ}
                lampNight={progress.lampNight}
                onDoorClick={openDoor}
                onWheelWalk={handleWheelWalk}
              />
            </Suspense>

            {/* Accessible Keyboard & Mobile Portrait Door Strip */}
            <nav
              aria-label="Dashboard Corridor Doors"
              style={{ width: 'min(96vw, 64rem)', zIndex: 35 }}
              className="fixed bottom-3 left-1/2 -translate-x-1/2 rounded-2xl border-2 border-[#2B2B2B] bg-[#FAF8F0]/95 text-[#12261A] px-3 py-2 shadow-lg backdrop-blur-sm"
            >
              <div className="flex items-center justify-between gap-2 mb-1.5 px-1">
                <span className="text-xs font-bold truncate" style={{ fontFamily: '"Patrick Hand", sans-serif' }}>
                  {focusDoorId
                    ? `Standing at Door ${focusDoorId} — Click the 3D door (or click Open Door) to enter:`
                    : 'Click a step below to walk to its door, then click the 3D door to open it:'}
                </span>
                <div className="flex items-center gap-2 shrink-0">
                  {focusDoorId && (() => {
                    const fd = doors.find((d) => d.id === focusDoorId);
                    if (!fd) return null;
                    const isLocked = fd.kind === 'step' && fd.id > progress.unlockedUpTo;
                    return (
                      <button
                        type="button"
                        onClick={() => openDoor(fd)}
                        disabled={isLocked}
                        className="px-3 py-0.5 rounded-full bg-[#166534] hover:bg-[#14532D] disabled:opacity-40 text-white text-xs font-bold cursor-pointer"
                      >
                        {isLocked ? `🔒 Locked` : `Open Door →`}
                      </button>
                    );
                  })()}
                  <button
                    type="button"
                    onClick={toggleSimpleView}
                    className="sm:hidden shrink-0 text-[11px] font-bold underline text-[#166534] cursor-pointer"
                  >
                    Simple view
                  </button>
                </div>
              </div>
              <div className="flex items-center justify-start gap-2 overflow-x-auto pb-1">
                {doors.map((door) => {
                  const completed = progress.completedSteps.includes(door.id);
                  const locked = door.kind === 'step' && door.id > progress.unlockedUpTo;
                  const statusWord = completed ? 'completed' : locked ? 'locked' : 'unlocked';
                  const isFocusedHere = focusDoorId === door.id;
                  return (
                    <button
                      key={door.id}
                      type="button"
                      onKeyUp={(e) => {
                        if (e.key === 'Tab') walkToDoor(door);
                      }}
                      onClick={() => {
                        if (isFocusedHere) {
                          openDoor(door);
                        } else {
                          walkToDoor(door);
                        }
                      }}
                      aria-label={`${door.kind === 'tools' ? 'Door 10: Advanced Tools' : `Step ${door.id}: ${door.title}`}, ${statusWord}`}
                      title={locked ? `Complete Step ${door.id - 1} first` : isFocusedHere ? `Click again to open ${door.title}` : `Walk to ${door.title}`}
                      className={`shrink-0 px-3 py-2 sm:py-1.5 rounded-xl border-2 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                        isFocusedHere
                          ? 'bg-[#A3E635] border-[#166534] text-[#12261A] ring-2 ring-[#166534]'
                          : locked
                          ? 'bg-[#E5E0D0] border-[#2B2B2B]/40 text-[#55705E]'
                          : completed
                          ? 'bg-[#A3E635]/40 border-[#166534] text-[#12261A]'
                          : 'bg-white border-[#2B2B2B] hover:border-[#166534] ring-2 ring-[#A3E635]/60 text-[#12261A]'
                      }`}
                    >
                      {completed && <Check className="w-3.5 h-3.5 text-[#166534]" />}
                      {locked && <Lock className="w-3.5 h-3.5" />}
                      <span className="whitespace-nowrap">{door.title}</span>
                    </button>
                  );
                })}
              </div>
            </nav>
          </>
        ) : (
          <AnimatePresence mode="wait">
            <Suspense
              fallback={
                <div className="p-10 text-center font-bold">Opening sketched room...</div>
              }
            >
              <LazyStepSceneView
                key={activeDoor.id}
                doorId={activeDoor.id}
                title={activeDoor.title}
                lampNight={progress.lampNight}
                bridgeState={bridge}
              />
            </Suspense>
          </AnimatePresence>
        )}
      </div>

      {/* Doors Drawer Menu */}
      {menuOpen && (
        <div className="fixed inset-0 bg-black/40 flex justify-end" style={{ zIndex: 80 }} onClick={() => setMenuOpen(false)}>
          <div
            className="w-80 max-w-full h-full bg-[#FAF8F0] text-[#12261A] border-l-2 border-[#2B2B2B] p-4 overflow-y-auto space-y-2"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b border-[#2B2B2B]/20">
              <h3 className="text-2xl font-bold" style={{ fontFamily: '"Caveat Brush", cursive' }}>
                Corridor Doors ({doors.length})
              </h3>
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                className="p-1.5 rounded-full hover:bg-[#E5E0D0] cursor-pointer"
                aria-label="Close menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {doors.map((door) => {
              const completed = progress.completedSteps.includes(door.id);
              const locked = door.kind === 'step' && door.id > progress.unlockedUpTo;
              return (
                <button
                  key={door.id}
                  type="button"
                  onClick={() => openDoor(door)}
                  className={`w-full text-left px-3 py-2.5 rounded-xl border-2 flex items-center justify-between gap-2 text-sm font-bold cursor-pointer ${
                    locked
                      ? 'bg-[#E5E0D0] border-[#2B2B2B]/30 text-[#55705E]'
                      : activeDoorId === door.id
                      ? 'bg-[#A3E635] border-[#166534] text-[#12261A]'
                      : 'bg-white border-[#2B2B2B] hover:bg-[#F4F1E6]'
                  }`}
                >
                  <span>{door.title}</span>
                  {completed ? (
                    <Check className="w-4 h-4 text-[#166534]" />
                  ) : locked ? (
                    <Lock className="w-4 h-4" />
                  ) : (
                    <ArrowRight className="w-4 h-4 text-[#166534]" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default CorridorApp;
