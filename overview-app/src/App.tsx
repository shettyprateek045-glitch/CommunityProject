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
      <main className="bg-black text-white min-h-screen selection:bg-leaf selection:text-black">
        <HeroSection />
        <Suspense fallback={null}>
          <CapabilitiesSection />
        </Suspense>
      </main>
    </MotionConfig>
  );
};

export default App;
