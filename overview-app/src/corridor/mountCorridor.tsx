import React from 'react';
import { createRoot } from 'react-dom/client';
import './corridor.css';
import { CorridorApp } from './CorridorApp';

let mountedRoot: ReturnType<typeof createRoot> | null = null;

export function mountAgroProfitCorridor(targetEl: HTMLElement | null) {
  if (!targetEl) return;
  if (!mountedRoot) {
    mountedRoot = createRoot(targetEl);
  }
  mountedRoot.render(
    <React.StrictMode>
      <CorridorApp />
    </React.StrictMode>
  );
}

if (typeof window !== 'undefined') {
  (window as any).mountAgroProfitCorridor = mountAgroProfitCorridor;
}
