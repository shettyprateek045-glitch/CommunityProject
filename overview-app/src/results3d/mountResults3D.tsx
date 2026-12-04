import React from 'react';
import ReactDOM from 'react-dom/client';
import './results3d.css';
import { Results3DView, Results3DViewProps } from './Results3DView';

const rootMap = new WeakMap<HTMLElement, ReactDOM.Root>();

export function mountAgroProfitResults3D(container: HTMLElement, props: Results3DViewProps): void {
  if (!container) return;
  let root = rootMap.get(container);
  if (!root) {
    root = ReactDOM.createRoot(container);
    rootMap.set(container, root);
  }
  root.render(
    <React.StrictMode>
      <Results3DView {...props} />
    </React.StrictMode>
  );
}

export function unmountAgroProfitResults3D(container: HTMLElement): void {
  const root = rootMap.get(container);
  if (root) {
    root.unmount();
    rootMap.delete(container);
  }
}

declare global {
  interface Window {
    mountAgroProfitResults3D?: typeof mountAgroProfitResults3D;
    unmountAgroProfitResults3D?: typeof unmountAgroProfitResults3D;
  }
}

if (typeof window !== 'undefined') {
  window.mountAgroProfitResults3D = mountAgroProfitResults3D;
  window.unmountAgroProfitResults3D = unmountAgroProfitResults3D;
}
