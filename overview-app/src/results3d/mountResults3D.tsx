import React from 'react';
import './results3d.css';
import type { Results3DViewProps } from './Results3DView';
import type { Weather3DViewProps } from './Weather3DView';
import type { SoilFertilizer3DViewProps } from './SoilFertilizer3DView';
import type { FarmProfile3DViewProps } from './FarmProfile3DView';
import type { LastCrop3DViewProps } from './LastCrop3DView';
import type { MarketVerify3DViewProps } from './MarketVerify3DView';
import { LocationDiveEngine, DiveStageCallbacks } from './LocationDiveEngine';

type ReactRootHandle = {
  render: (node: React.ReactNode) => void;
  unmount: () => void;
};

const rootMap = new WeakMap<HTMLElement, ReactRootHandle>();
const mountGenMap = new WeakMap<HTMLElement, number>();

function bumpMountGeneration(container: HTMLElement): number {
  const next = (mountGenMap.get(container) ?? 0) + 1;
  mountGenMap.set(container, next);
  return next;
}

async function lazyMountView<T extends object>(
  container: HTMLElement,
  loader: () => Promise<React.ComponentType<T>>,
  props: T
): Promise<void> {
  if (!container) return;
  const gen = bumpMountGeneration(container);

  const [{ createRoot }, Component] = await Promise.all([
    import('react-dom/client'),
    loader(),
  ]);

  if (mountGenMap.get(container) !== gen || !container.isConnected) {
    return;
  }

  let root = rootMap.get(container);
  if (!root) {
    root = createRoot(container);
    rootMap.set(container, root);
  }
  root.render(
    <React.StrictMode>
      <Component {...props} />
    </React.StrictMode>
  );
}

export function unmountAgroProfitWidget(container: HTMLElement): void {
  if (!container) return;
  bumpMountGeneration(container);
  const root = rootMap.get(container);
  if (root) {
    root.unmount();
    rootMap.delete(container);
  }
}

export function mountAgroProfitResults3D(container: HTMLElement, props: Results3DViewProps): void {
  void lazyMountView(container, () => import('./Results3DView').then((m) => m.Results3DView), props);
}

export function unmountAgroProfitResults3D(container: HTMLElement): void {
  unmountAgroProfitWidget(container);
}

export function mountAgroProfitWeather3D(container: HTMLElement, props: Weather3DViewProps): void {
  void lazyMountView(container, () => import('./Weather3DView').then((m) => m.Weather3DView), props);
}

export function unmountAgroProfitWeather3D(container: HTMLElement): void {
  unmountAgroProfitWidget(container);
}

export function mountAgroProfitSoil3D(container: HTMLElement, props: SoilFertilizer3DViewProps): void {
  void lazyMountView(container, () => import('./SoilFertilizer3DView').then((m) => m.SoilFertilizer3DView), props);
}

export function unmountAgroProfitSoil3D(container: HTMLElement): void {
  unmountAgroProfitWidget(container);
}

export function mountAgroProfitFarm3D(container: HTMLElement, props: FarmProfile3DViewProps): void {
  void lazyMountView(container, () => import('./FarmProfile3DView').then((m) => m.FarmProfile3DView), props);
}

export function unmountAgroProfitFarm3D(container: HTMLElement): void {
  unmountAgroProfitWidget(container);
}

export function mountAgroProfitLastCrop3D(container: HTMLElement, props: LastCrop3DViewProps): void {
  void lazyMountView(container, () => import('./LastCrop3DView').then((m) => m.LastCrop3DView), props);
}

export function unmountAgroProfitLastCrop3D(container: HTMLElement): void {
  unmountAgroProfitWidget(container);
}

export function mountAgroProfitMarket3D(container: HTMLElement, props: MarketVerify3DViewProps): void {
  void lazyMountView(container, () => import('./MarketVerify3DView').then((m) => m.MarketVerify3DView), props);
}

export function unmountAgroProfitMarket3D(container: HTMLElement): void {
  unmountAgroProfitWidget(container);
}

export function createAgroProfitLocationDive(
  container: HTMLElement,
  initialLat: number,
  initialLon: number,
  callbacks: DiveStageCallbacks = {}
): LocationDiveEngine {
  return new LocationDiveEngine(container, initialLat, initialLon, callbacks);
}

declare global {
  interface Window {
    mountAgroProfitResults3D?: typeof mountAgroProfitResults3D;
    unmountAgroProfitResults3D?: typeof unmountAgroProfitResults3D;
    mountAgroProfitWeather3D?: typeof mountAgroProfitWeather3D;
    unmountAgroProfitWeather3D?: typeof unmountAgroProfitWeather3D;
    mountAgroProfitSoil3D?: typeof mountAgroProfitSoil3D;
    unmountAgroProfitSoil3D?: typeof unmountAgroProfitSoil3D;
    mountAgroProfitFarm3D?: typeof mountAgroProfitFarm3D;
    unmountAgroProfitFarm3D?: typeof unmountAgroProfitFarm3D;
    mountAgroProfitLastCrop3D?: typeof mountAgroProfitLastCrop3D;
    unmountAgroProfitLastCrop3D?: typeof unmountAgroProfitLastCrop3D;
    mountAgroProfitMarket3D?: typeof mountAgroProfitMarket3D;
    unmountAgroProfitMarket3D?: typeof unmountAgroProfitMarket3D;
    createAgroProfitLocationDive?: typeof createAgroProfitLocationDive;
  }
}

if (typeof window !== 'undefined') {
  window.mountAgroProfitResults3D = mountAgroProfitResults3D;
  window.unmountAgroProfitResults3D = unmountAgroProfitResults3D;
  window.mountAgroProfitWeather3D = mountAgroProfitWeather3D;
  window.unmountAgroProfitWeather3D = unmountAgroProfitWeather3D;
  window.mountAgroProfitSoil3D = mountAgroProfitSoil3D;
  window.unmountAgroProfitSoil3D = unmountAgroProfitSoil3D;
  window.mountAgroProfitFarm3D = mountAgroProfitFarm3D;
  window.unmountAgroProfitFarm3D = unmountAgroProfitFarm3D;
  window.mountAgroProfitLastCrop3D = mountAgroProfitLastCrop3D;
  window.unmountAgroProfitLastCrop3D = unmountAgroProfitLastCrop3D;
  window.mountAgroProfitMarket3D = mountAgroProfitMarket3D;
  window.unmountAgroProfitMarket3D = unmountAgroProfitMarket3D;
  window.createAgroProfitLocationDive = createAgroProfitLocationDive;
}
