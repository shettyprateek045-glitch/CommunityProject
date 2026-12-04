/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./templates/index.html",
    "./templates/login.html",
    "./templates/share.html",
    "./static/js/app.js",
    "./static/js/earth3d.js",
    "./static/js/leafTransition.js"
  ],
  safelist: [
    { pattern: /^(bg|text|border)-(emerald|rose|amber|blue|slate|indigo)-(50|100|200|300|400|500|600|700|800|900)$/ },
    { pattern: /^(bg|text|border)-(emerald|rose|amber|blue|slate)-(50|100|200|600|700|800)\/(20|40|60|80)$/ }
  ],
  theme: {
    extend: {
      fontFamily: {
        heading: ["'Instrument Serif'", 'serif'],
        body: ["'Barlow'", 'sans-serif'],
      },
      colors: {
        leaf: { DEFAULT: '#A3E635', soft: 'rgba(163,230,53,0.15)' },
        forest: {
          50: '#f1f8e9', 100: '#dcedc8', 200: '#c5e1a5', 300: '#aed581',
          400: '#9ccc65', 500: '#7cb342', 600: '#558b2f', 700: '#33691e',
          800: '#2e7d32', 900: '#1b5e20', 950: '#0d3810',
        },
        earth: {
          50: '#fdfbf7', 100: '#f7f2ea', 200: '#ebdccb', 300: '#dec2a7',
          400: '#cca280', 500: '#b8855d', 600: '#9e6945', 700: '#7e4f35',
          800: '#643f2d', 900: '#4e3226',
        },
      },
    },
  },
  plugins: [],
};
