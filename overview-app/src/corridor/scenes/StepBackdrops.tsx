import React from 'react';
import { motion } from 'framer-motion';

export const LocationBackdrop: React.FC<{ lampNight: boolean }> = ({ lampNight }) => (
  <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
    {/* Hand-drawn Map Desk & Compass */}
    <svg className="absolute right-6 top-20 w-44 h-44 opacity-30" viewBox="0 0 180 180" fill="none">
      <circle cx="90" cy="90" r="72" stroke={lampNight ? '#E7E5E4' : '#2B2B2B'} strokeWidth="2.5" strokeDasharray="6 4" />
      <circle cx="90" cy="90" r="52" stroke={lampNight ? '#A3E635' : '#166534'} strokeWidth="2" />
      <motion.g
        animate={{ rotate: [-6, 6, -6] }}
        transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
        style={{ transformOrigin: '90px 90px' }}
      >
        <polygon points="90,26 98,90 90,82 82,90" fill="#A3E635" stroke="#2B2B2B" strokeWidth="2" />
        <polygon points="90,154 98,90 90,98 82,90" fill="#2B2B2B" />
      </motion.g>
    </svg>
    <svg className="absolute left-6 bottom-10 w-64 h-36 opacity-25" viewBox="0 0 260 140" fill="none">
      <path d="M12 110 Q75 40 135 85 T245 35" stroke={lampNight ? '#A3E635' : '#166534'} strokeWidth="3" strokeDasharray="8 6" />
      <circle cx="245" cy="35" r="8" fill="#A3E635" stroke="#2B2B2B" strokeWidth="2" />
    </svg>
  </div>
);

export const WeatherBackdrop: React.FC<{ lampNight: boolean }> = ({ lampNight }) => (
  <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
    {/* Pulsing Sun / Moon */}
    <motion.div
      animate={{ scale: [1, 1.08, 1] }}
      transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
      className="absolute right-12 top-20 w-28 h-28 opacity-45"
    >
      <svg viewBox="0 0 120 120" fill="none">
        <circle cx="60" cy="60" r="28" fill={lampNight ? '#FDE68A' : '#FACC15'} stroke="#2B2B2B" strokeWidth="2.5" />
        {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
          <line
            key={deg}
            x1="60"
            y1="14"
            x2="60"
            y2="24"
            stroke={lampNight ? '#FDE68A' : '#2B2B2B'}
            strokeWidth="2.5"
            transform={`rotate(${deg} 60 60)`}
          />
        ))}
      </svg>
    </motion.div>
    {/* Drifting Sketch Clouds */}
    <motion.svg
      animate={{ x: [-20, 45, -20] }}
      transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
      className="absolute left-10 top-24 w-48 h-24 opacity-35"
      viewBox="0 0 200 100"
      fill="none"
    >
      <path
        d="M35 72 H158 C172 72 180 62 178 50 C176 38 164 32 152 34 C146 18 128 12 112 20 C100 10 78 12 70 28 C54 26 38 34 36 48 C24 50 22 68 35 72 Z"
        fill={lampNight ? '#44403C' : '#FFFFFF'}
        stroke={lampNight ? '#E7E5E4' : '#2B2B2B'}
        strokeWidth="2.5"
      />
    </motion.svg>
  </div>
);

export const SoilBackdrop: React.FC<{ lampNight: boolean }> = ({ lampNight }) => (
  <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
    {/* Soil Sample Jar on Wooden Table */}
    <motion.svg
      animate={{ rotate: [-1.5, 1.5, -1.5] }}
      transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
      className="absolute right-8 bottom-12 w-36 h-48 opacity-35"
      viewBox="0 0 140 180"
      fill="none"
    >
      <rect x="34" y="20" width="72" height="16" rx="4" fill="#D6D3C4" stroke="#2B2B2B" strokeWidth="2.5" />
      <rect x="26" y="36" width="88" height="120" rx="14" fill={lampNight ? '#292524' : '#FAF8F0'} stroke="#2B2B2B" strokeWidth="2.5" />
      <rect x="30" y="96" width="80" height="56" rx="8" fill="#92400E" opacity="0.55" />
      <rect x="30" y="76" width="80" height="22" fill="#B45309" opacity="0.35" />
      <line x1="20" y1="158" x2="124" y2="158" stroke="#2B2B2B" strokeWidth="3" />
    </motion.svg>
  </div>
);

export const FertilizerBackdrop: React.FC<{ lampNight: boolean }> = ({ lampNight }) => (
  <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
    <motion.svg
      animate={{ y: [0, -6, 0] }}
      transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
      className="absolute left-8 top-28 w-36 h-44 opacity-30"
      viewBox="0 0 140 160"
      fill="none"
    >
      <path d="M40 38 L100 38 L112 138 L28 138 Z" fill={lampNight ? '#292524' : '#E7E2D3'} stroke="#2B2B2B" strokeWidth="2.5" />
      <text x="70" y="92" textAnchor="middle" fill="#166534" fontSize="22" fontWeight="bold" fontFamily="Caveat Brush">NPK</text>
    </motion.svg>
  </div>
);

export const FarmProfileBackdrop: React.FC<{ lampNight: boolean }> = ({ lampNight }) => (
  <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
    <svg className="absolute right-8 top-28 w-44 h-44 opacity-25" viewBox="0 0 160 160" fill="none">
      <rect x="20" y="20" width="120" height="120" stroke={lampNight ? '#A3E635' : '#166534'} strokeWidth="2.5" strokeDasharray="6 4" />
      <line x1="20" y1="80" x2="140" y2="80" stroke="#2B2B2B" strokeWidth="1.5" />
      <line x1="80" y1="20" x2="80" y2="140" stroke="#2B2B2B" strokeWidth="1.5" />
    </svg>
  </div>
);

export const RotationBackdrop: React.FC<{ lampNight: boolean }> = ({ lampNight }) => (
  <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
    {/* Fluttering Almanac Pages */}
    <motion.svg
      animate={{ rotate: [-3, 3, -3] }}
      transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
      className="absolute left-8 bottom-12 w-40 h-32 opacity-35"
      viewBox="0 0 160 120"
      fill="none"
    >
      <path d="M16 92 Q48 76 80 92 Q112 76 144 92 L144 26 Q112 12 80 26 Q48 12 16 26 Z" fill={lampNight ? '#292524' : '#FFFFFF'} stroke="#2B2B2B" strokeWidth="2.5" />
      <line x1="80" y1="26" x2="80" y2="92" stroke="#2B2B2B" strokeWidth="2" />
    </motion.svg>
  </div>
);

export const MarketBackdrop: React.FC<{ lampNight: boolean }> = ({ lampNight }) => (
  <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
    <motion.svg
      animate={{ rotate: [-4, 4, -4] }}
      transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
      style={{ transformOrigin: '70px 15px' }}
      className="absolute right-8 top-24 w-36 h-36 opacity-30"
      viewBox="0 0 140 140"
      fill="none"
    >
      <line x1="70" y1="15" x2="70" y2="45" stroke="#2B2B2B" strokeWidth="2.5" />
      <line x1="25" y1="45" x2="115" y2="45" stroke={lampNight ? '#A3E635' : '#166534'} strokeWidth="3" />
      <path d="M25 45 L15 88 L35 88 Z" stroke="#2B2B2B" strokeWidth="2" />
      <path d="M115 45 L105 88 L125 88 Z" stroke="#2B2B2B" strokeWidth="2" />
    </motion.svg>
  </div>
);
