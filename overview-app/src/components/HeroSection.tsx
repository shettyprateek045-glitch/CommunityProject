import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import gsap from 'gsap';
import { Sprout, ArrowUpRight, Play, Route, Layers, LogIn, RotateCcw } from 'lucide-react';
import { FadingVideo } from './FadingVideo';
import { BlurText } from './BlurText';
import { IntroLight, IntroLightHandle } from '../IntroLight';

const motionProps = (delay: number, visible: boolean) => ({
  initial: { filter: 'blur(10px)', opacity: 0, y: 24 },
  animate: visible
    ? { filter: 'blur(0px)', opacity: 1, y: 0 }
    : { filter: 'blur(10px)', opacity: 0, y: 24 },
  transition: { duration: 0.75, delay: visible ? delay : 0, ease: [0.25, 0.1, 0.25, 1] },
});

export const HeroSection: React.FC = () => {
  const introRef = useRef<IntroLightHandle>(null);
  const heroGroupRef = useRef<HTMLDivElement>(null);
  const [heroVisible, setHeroVisible] = useState(false);

  const scrollToFeatures = (e: React.MouseEvent) => {
    e.preventDefault();
    const el = document.getElementById('features');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSettledStagger = useCallback(() => {
    setHeroVisible(true);
    if (heroGroupRef.current) {
      const items = heroGroupRef.current.querySelectorAll('.hero-stagger-item');
      gsap.fromTo(
        items,
        { opacity: 0, y: 24 },
        { opacity: 1, y: 0, duration: 0.75, stagger: 0.1, ease: 'power3.out', overwrite: 'auto' }
      );
    }
  }, []);

  useEffect(() => {
    (window as unknown as { replayAgroProfitIntro?: () => void }).replayAgroProfitIntro = () => {
      setHeroVisible(false);
      introRef.current?.replay();
    };
  }, []);

  return (
    <section id="overview" className="h-screen w-full overflow-hidden bg-night-950 relative flex flex-col justify-between">
      {/* IntroLight Full-Screen WebGL Shader + Half-Res UnrealBloomPass Behind Content */}
      <IntroLight ref={introRef} onSettledStaggerTrigger={handleSettledStagger} />

      {/* Visible Lime-Green Ambient Radial Backdrop */}
      <div
        className="absolute inset-0 z-[1] pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 50% 44%, rgba(163, 230, 53, 0.22) 0%, rgba(22, 101, 52, 0.16) 38%, rgba(5, 9, 10, 0.0) 75%)',
        }}
      />

      {/* Background drone video softly blended below/after hero settle */}
      <div
        className="absolute inset-0 z-[1] pointer-events-none transition-opacity duration-1000"
        style={{ opacity: heroVisible ? 0.28 : 0 }}
      >
        <FadingVideo
          src={['/videos/hero-fields.mp4', '/static/videos/hero-fields.mp4']}
          className="w-full h-full object-cover object-center mix-blend-screen"
          style={{ width: '100%', height: '100%' }}
        />
      </div>

      {/* Atmospheric WCAG AA contrast vignette behind hero typography */}
      <div
        className="absolute inset-0 z-[2] pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 50% 48%, rgba(5, 9, 10, 0.48) 0%, rgba(5, 9, 10, 0.24) 48%, rgba(5, 9, 10, 0.72) 100%)',
        }}
      />

      {/* 1. Fixed Top Navbar */}
      <header className="fixed top-4 left-0 right-0 z-50 flex items-center justify-between px-6 lg:px-12 pointer-events-none">
        {/* Left Sprout Brand */}
        <a
          href="/"
          className="liquid-glass h-11 w-11 rounded-full flex items-center justify-center transition-transform hover:scale-105 pointer-events-auto shadow-md"
          aria-label="AgroProfit AI Home"
        >
          <Sprout size={20} strokeWidth={1.5} className="text-leaf" />
        </a>

        {/* Center Navigation Pill */}
        <nav className="hidden md:flex items-center gap-1 liquid-glass rounded-full px-2 py-1 pointer-events-auto shadow-lg backdrop-blur-md">
          <a
            href="#overview"
            className="px-3 py-1.5 text-xs lg:text-sm font-medium text-white/90 font-body hover:text-white transition-colors whitespace-nowrap"
          >
            Overview
          </a>
          <a
            href="#features"
            onClick={scrollToFeatures}
            className="px-3 py-1.5 text-xs lg:text-sm font-medium text-white/90 font-body hover:text-white transition-colors whitespace-nowrap"
          >
            How It Works
          </a>
          <a
            href="#features"
            onClick={scrollToFeatures}
            className="px-3 py-1.5 text-xs lg:text-sm font-medium text-white/90 font-body hover:text-white transition-colors whitespace-nowrap"
          >
            Features
          </a>
          <a
            href="/login"
            className="px-3 py-1.5 text-xs lg:text-sm font-medium text-white/90 font-body hover:text-white transition-colors whitespace-nowrap"
          >
            Login
          </a>

          <a
            href="/login"
            className="ml-1 inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-lime-400 text-night-950 text-xs lg:text-sm font-semibold hover:bg-lime-400/90 transition-colors shadow-xs whitespace-nowrap"
          >
            <span>Login / Get Started</span>
            <ArrowUpRight size={14} strokeWidth={2} />
          </a>
        </nav>

        {/* Right Action: Sign In Button */}
        <div className="pointer-events-auto">
          <a
            href="/login"
            className="liquid-glass rounded-full px-4 h-11 flex items-center gap-1.5 text-xs lg:text-sm font-semibold text-white/90 hover:text-white hover:border-leaf transition-colors whitespace-nowrap shadow-md"
          >
            <LogIn size={15} strokeWidth={1.5} className="text-leaf" />
            <span>Sign In</span>
          </a>
        </div>
      </header>

      {/* 2. Main Center Content */}
      <div ref={heroGroupRef} className="relative z-10 flex-1 flex flex-col items-center justify-center pt-20 pb-4 px-4 text-center max-w-4xl mx-auto">
        {/* Badge */}
        <motion.div
          {...motionProps(0.0, heroVisible)}
          className="hero-stagger-item liquid-glass rounded-full px-3.5 py-1.5 flex items-center gap-2 mb-3"
        >
          <span className="bg-leaf text-black text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
            New
          </span>
          <span className="text-xs font-body text-white/90">
            Now with soil photo analysis
          </span>
        </motion.div>

        {/* Headline */}
        <div className="hero-stagger-item w-full max-w-3xl drop-shadow-[0_4px_20px_rgba(3,10,20,0.95)]" style={{ opacity: heroVisible ? 1 : 0 }}>
          <BlurText
            text="Grow Smarter. Predict Better. Profit More."
            highlight={["Smarter.", "Profit"]}
            className="text-4xl sm:text-5xl md:text-6xl lg:text-[4.75rem] font-heading italic text-white leading-[0.88] tracking-[-3px]"
            delayOffset={heroVisible ? 0.1 : 99}
          />
        </div>

        {/* Subtext */}
        <motion.p
          {...motionProps(0.2, heroVisible)}
          className="hero-stagger-item text-xs sm:text-sm md:text-base text-white max-w-xl font-body font-normal leading-snug mt-3 text-center drop-shadow-[0_2px_14px_rgba(3,10,20,0.98)]"
        >
          Hyperlocal Agronomic Suitability + Profit &amp; Risk Intelligence Engine — uniting ISRIC SoilGrids, Open-Meteo climate feeds, and APMC mandi economics in 7 clear steps.
        </motion.p>

        {/* CTA Buttons -> Leading to Login Page */}
        <motion.div
          {...motionProps(0.3, heroVisible)}
          className="hero-stagger-item mt-4 flex flex-wrap gap-5 items-center justify-center"
        >
          <a
            href="/login"
            className="rounded-full px-5 py-2.5 flex items-center gap-2 text-xs sm:text-sm font-semibold bg-lime-400 text-night-950 hover:bg-lime-400/90 transition-colors group whitespace-nowrap shadow-lg"
          >
            <span>Analyze My Farm</span>
            <ArrowUpRight
              size={15}
              strokeWidth={2}
              className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 text-night-950"
            />
          </a>

          <a
            href="#features"
            onClick={scrollToFeatures}
            className="flex items-center gap-2 text-xs sm:text-sm text-white/85 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            <div className="w-6 h-6 rounded-full liquid-glass flex items-center justify-center text-leaf">
              <Play size={12} strokeWidth={1.5} className="ml-0.5 fill-current" />
            </div>
            <span>See How It Works</span>
          </a>
        </motion.div>

        {/* Info Cards */}
        <motion.div
          {...motionProps(0.4, heroVisible)}
          className="hero-stagger-item mt-5 flex flex-wrap justify-center gap-3 sm:gap-4"
        >
          {/* Card 1 */}
          <div className="liquid-glass p-4 w-[180px] sm:w-[200px] rounded-[1.2rem] text-left">
            <div className="text-leaf">
              <Route size={18} strokeWidth={1.5} />
            </div>
            <div className="text-3xl sm:text-4xl font-heading italic tracking-[-1px] leading-none mt-2.5 text-white">
              7 Steps
            </div>
            <div className="text-xs sm:text-sm text-white/80 font-body font-light mt-1.5 leading-tight">
              From Your Location to a Verified Crop Decision
            </div>
          </div>

          {/* Card 2 */}
          <div className="liquid-glass p-4 w-[180px] sm:w-[200px] rounded-[1.2rem] text-left">
            <div className="text-leaf">
              <Layers size={18} strokeWidth={1.5} />
            </div>
            <div className="text-3xl sm:text-4xl font-heading italic tracking-[-1px] leading-none mt-2.5 text-white">
              4 Signals
            </div>
            <div className="text-xs sm:text-sm text-white/80 font-body font-light mt-1.5 leading-tight">
              Location, Weather, Soil & Farm History Combined
            </div>
          </div>
        </motion.div>
      </div>

      {/* Subtle Bottom-Right Replay Control (wrapper avoids .liquid-glass position:relative override) */}
      <div className="absolute bottom-5 right-5 z-20">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setHeroVisible(false);
            introRef.current?.replay();
          }}
          title="Replay Hero Intro"
          aria-label="Replay Hero Intro"
          className="liquid-glass w-9 h-9 rounded-full flex items-center justify-center text-white/80 hover:text-leaf border border-white/20 transition cursor-pointer shadow-lg"
        >
          <RotateCcw size={14} />
        </button>
      </div>

      {/* 3. Bottom Bar */}
      <motion.div
        {...motionProps(0.5, heroVisible)}
        className="relative z-10 flex flex-col items-center gap-2 pb-5 pt-1 px-4"
      >
        <div className="liquid-glass rounded-full px-4 py-1 text-[11px] sm:text-xs text-white/80">
          Every recommendation is built from
        </div>

        <div className="flex row gap-6 md:gap-12 flex-wrap justify-center items-center">
          {["Location", "Weather", "Soil", "Farm Profile", "Crop History"].map((signal, idx) => (
            <span
              key={idx}
              className="font-heading italic text-xl sm:text-2xl md:text-3xl tracking-tight text-white/90 hover:text-leaf transition-colors cursor-default"
            >
              {signal}
            </span>
          ))}
        </div>
      </motion.div>
    </section>
  );
};
