import React, { Suspense, lazy } from 'react';
import { MotionConfig } from 'framer-motion';
import { HeroSection } from './components/HeroSection';

const CapabilitiesSection = lazy(() =>
  import('./components/CapabilitiesSection').then((m) => ({
    default: m.CapabilitiesSection,
  }))
);

export const App: React.FC = () => {
  return (
    <MotionConfig reducedMotion="user">
      <main className="bg-night-950 text-white min-h-screen selection:bg-lime-400 selection:text-night-950">
        <HeroSection />
        <Suspense fallback={null}>
          <CapabilitiesSection />
        </Suspense>
      </main>
    </MotionConfig>
  );
};

export default App;
