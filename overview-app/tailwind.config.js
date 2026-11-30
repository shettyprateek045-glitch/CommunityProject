/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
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
          soft: 'rgba(163,230,53,0.15)'
        }
      }
    },
  },
  plugins: [],
}
