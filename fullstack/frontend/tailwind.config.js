/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        slate: {
          850: '#172033',
        },
        ipos: {
          navy: '#0b1329',
          dark: '#070c1b',
          card: '#121c38',
          border: '#1f293d',
          gold: '#f59e0b',
        }
      }
    },
  },
  plugins: [],
}
