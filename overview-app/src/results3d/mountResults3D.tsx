import React from 'react';
import ReactDOM from 'react-dom/client';
import './results3d.css';
import { Results3DView, Results3DViewProps } from './Results3DView';
import { Weather3DView, Weather3DViewProps } from './Weather3DView';
import { SoilFertilizer3DView, SoilFertilizer3DViewProps } from './SoilFertilizer3DView';

const rootMap = new WeakMap<HTMLElement, ReactDOM.Root>();

function mountReactWidget<T extends object>(
  container: HTMLElement,
  Component: React.ComponentType<T>,
  props: T
): void {
  if (!container) return;
  let root = rootMap.get(container);
  if (!root) {
    root = ReactDOM.createRoot(container);
    rootMap.set(container, root);
  }
  root.render(
    <React.StrictMode>
      <Component {...props} />
    </React.StrictMode>
  );
}

export function unmountAgroProfitWidget(container: HTMLElement): void {
  const root = rootMap.get(container);
  if (root) {
    root.unmount();
    rootMap.delete(container);
  }
}

export function mountAgroProfitResults3D(container: HTMLElement, props: Results3DViewProps): void {
  mountReactWidget(container, Results3DView, props);
}

export function unmountAgroProfitResults3D(container: HTMLElement): void {
  unmountAgroProfitWidget(container);
}

export function mountAgroProfitWeather3D(container: HTMLElement, props: Weather3DViewProps): void {
  mountReactWidget(container, Weather3DView, props);
}

export function unmountAgroProfitWeather3D(container: HTMLElement): void {
  unmountAgroProfitWidget(container);
}

export function mountAgroProfitSoil3D(container: HTMLElement, props: SoilFertilizer3DViewProps): void {
  mountReactWidget(container, SoilFertilizer3DView, props);
}

export function unmountAgroProfitSoil3D(container: HTMLElement): void {
  unmountAgroProfitWidget(container);
}

declare global {
  interface Window {
    mountAgroProfitResults3D?: typeof mountAgroProfitResults3D;
    unmountAgroProfitResults3D?: typeof unmountAgroProfitResults3D;
    mountAgroProfitWeather3D?: typeof mountAgroProfitWeather3D;
    unmountAgroProfitWeather3D?: typeof unmountAgroProfitWeather3D;
    mountAgroProfitSoil3D?: typeof mountAgroProfitSoil3D;
    unmountAgroProfitSoil3D?: typeof unmountAgroProfitSoil3D;
  }
}

if (typeof window !== 'undefined') {
  window.mountAgroProfitResults3D = mountAgroProfitResults3D;
  window.unmountAgroProfitResults3D = unmountAgroProfitResults3D;
  window.mountAgroProfitWeather3D = mountAgroProfitWeather3D;
  window.unmountAgroProfitWeather3D = unmountAgroProfitWeather3D;
  window.mountAgroProfitSoil3D = mountAgroProfitSoil3D;
  window.unmountAgroProfitSoil3D = unmountAgroProfitSoil3D;
}
