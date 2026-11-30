import React from 'react';
import { MotionConfig } from 'framer-motion';
import { HeroSection } from './components/HeroSection';
import { CapabilitiesSection } from './components/CapabilitiesSection';

export const App: React.FC = () => {
  return (
    <MotionConfig reducedMotion="user">
      <main className="bg-black text-white min-h-screen selection:bg-leaf selection:text-black">
        <HeroSection />
        <CapabilitiesSection />
      </main>
    </MotionConfig>
  );
};

export default App;
