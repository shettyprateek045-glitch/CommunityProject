/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./templates/**/*.html",
    "./static/js/**/*.js",
    "./overview-app/src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        heading: ["'Instrument Serif'", 'serif'],
        body: ["'Barlow'", 'sans-serif'],
      },
      colors: {
        leaf: {
          DEFAULT: '#A3E635',
          soft: 'rgba(163,230,53,0.15)',
          700: 'var(--color-leaf-700, #166534)',
          900: 'var(--color-leaf-900, #14532D)',
        },
        lime: {
          400: 'var(--color-lime-400, #A3E635)',
        },
        cream: {
          50: 'var(--color-cream-50, #F7F5EC)',
        },
        card: 'var(--color-card, #FFFFFF)',
        line: 'var(--color-line, #D6E4CF)',
        ink: {
          DEFAULT: 'var(--color-ink, #12261A)',
          soft: 'var(--color-ink-soft, #55705E)',
        },
        warn: 'var(--color-warn, #F59E0B)',
        danger: 'var(--color-danger, #DC2626)',
        water: 'var(--color-water, #0284C7)',
        night: {
          950: 'var(--color-night-950, #05090A)',
          900: 'var(--color-night-900, #07100A)',
        },
        scanner: 'var(--color-scanner-teal, #0F766E)',
        schemes: 'var(--color-schemes-gold, #B45309)',
      },
    },
  },
  plugins: [],
};
