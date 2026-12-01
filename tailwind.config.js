/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: { ink: '#040404', paper: '#FBFBFB', sky: '#95B0DF', lime: '#F5FFC7', mute: '#8E9096' },
      fontFamily: { head: ['Alexandria', 'sans-serif'], body: ['"Readex Pro"', 'sans-serif'] },
    },
  },
  plugins: [],
}
