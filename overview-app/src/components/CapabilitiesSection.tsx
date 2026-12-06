import React from 'react';
import { motion } from 'framer-motion';
import { MapPin, ScanLine, TrendingUp, ArrowUpRight } from 'lucide-react';
import { FadingVideo } from './FadingVideo';

interface CapabilityCardProps {
  step: string;
  title: string;
  icon: React.ReactNode;
  tags: string[];
  body: string;
  delay: number;
}

const CapabilityCard: React.FC<CapabilityCardProps> = ({
  step,
  title,
  icon,
  tags,
  body,
  delay,
}) => {
  return (
    <motion.div
      initial={{ filter: 'blur(10px)', opacity: 0, y: 30 }}
      whileInView={{ filter: 'blur(0px)', opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.8, delay, ease: [0.25, 0.1, 0.25, 1] }}
      className="liquid-glass rounded-[1.25rem] p-6 min-h-[340px] flex flex-col justify-between group hover:shadow-[0_8px_30px_rgb(0,0,0,0.15)] transition-all"
    >
      {/* Top Row: Icon + Tags */}
      <div className="flex items-start justify-between gap-3">
        <div className="liquid-glass h-11 w-11 rounded-[0.75rem] flex items-center justify-center shrink-0 text-leaf">
          {icon}
        </div>

        <div className="flex flex-wrap justify-end gap-1.5">
          {tags.map((tag, idx) => (
            <span
              key={idx}
              className="liquid-glass rounded-full px-3 py-1 text-[11px] text-white/90 font-body whitespace-nowrap"
            >
              {tag}
            </span>
          ))}
        </div>
      </div>

      {/* Spacer */}
      <div className="flex-1 my-4" />

      {/* Bottom Content */}
      <div>
        <div className="text-xs font-body text-leaf mb-2 tracking-widest font-semibold">
          {step}
        </div>
        <h3 className="font-heading italic text-3xl md:text-4xl tracking-[-1px] leading-none text-white">
          {title}
        </h3>
        <p className="mt-3 text-sm text-white/90 font-body font-light leading-snug max-w-[32ch]">
          {body}
        </p>
      </div>
    </motion.div>
  );
};

export const CapabilitiesSection: React.FC = () => {
  const cards = [
    {
      step: '01',
      title: 'Know Your Field',
      icon: <MapPin size={20} strokeWidth={1.5} />,
      tags: ['Auto Location', 'Live Weather', 'Rainfall', 'Season'],
      body: "Detects your location and pulls current weather and seasonal conditions, so every recommendation starts from what's actually happening on your land.",
      delay: 0.1,
    },
    {
      step: '02',
      title: 'Read Your Soil',
      icon: <ScanLine size={20} strokeWidth={1.5} />,
      tags: ['Soil Photo Model', 'Soil Type', 'Farm Profile', 'Last Crop'],
      body: 'Upload a photo of your soil and our trained model identifies its type, then combines it with your farm size, water availability, and previous crop.',
      delay: 0.25,
    },
    {
      step: '03',
      title: 'Choose With Confidence',
      icon: <TrendingUp size={20} strokeWidth={1.5} />,
      tags: ['Crop Ranking', 'Why This Crop', 'Market View', 'Profit Focus'],
      body: 'Get a ranked list of suitable crops with a clear explanation for each pick — the soil, weather, and history factors behind it — so you decide, not guess.',
      delay: 0.4,
    },
  ];

  return (
    <section id="features" className="min-h-screen overflow-hidden bg-night-950 relative flex flex-col justify-between">
      {/* Background Video with dark overlay */}
      <FadingVideo
        src={['/videos/crops-closeup.mp4', '/static/videos/crops-closeup.mp4']}
        className="absolute inset-0 w-full h-full object-cover z-0"
      />
      <div className="absolute inset-0 bg-night-950/60 z-[1] pointer-events-none" />

      {/* Content */}
      <div className="relative z-10 px-6 sm:px-10 md:px-16 lg:px-20 pt-20 pb-10 flex flex-col justify-between min-h-screen max-w-7xl mx-auto w-full">
        {/* Header */}
        <div className="mb-2">
          <div className="text-sm font-body text-white/80 mb-3 tracking-wide">
            // How It Works
          </div>
          <h2 className="font-heading italic text-5xl md:text-6xl lg:text-[5.5rem] leading-[0.9] tracking-[-3px] whitespace-pre-line text-white">
            From soil to harvest,{'\n'}every decision explained
          </h2>
        </div>

        {/* 3 Cards Grid */}
        <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
          {cards.map((c, idx) => (
            <CapabilityCard key={idx} {...c} />
          ))}
        </div>

        {/* Closing CTA Row -> Leading to Login Page */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay: 0.5 }}
          className="mt-8 flex flex-col md:flex-row items-center justify-between gap-4 pt-6 border-t border-white/10"
        >
          <p className="font-body font-light text-white/80 text-base">
            Ready to plan your next season?
          </p>

          <a
            href="/login"
            className="inline-flex items-center gap-2 rounded-full px-6 py-3 bg-lime-400 text-night-950 font-semibold hover:bg-lime-400/90 transition-colors shadow-md group whitespace-nowrap"
          >
            <span>Start With Your Location</span>
            <ArrowUpRight
              size={16}
              strokeWidth={2}
              className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            />
          </a>
        </motion.div>
      </div>
    </section>
  );
};
