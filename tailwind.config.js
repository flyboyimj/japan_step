/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        hinomaru: { DEFAULT: '#BC002D', dark: '#8F0022', light: '#F9E5EA' },
        sumi: { DEFAULT: '#1A1A1A', 800: '#232323', 700: '#2E2E2E', 600: '#3B3B3B' },
        washi: { DEFAULT: '#FAFAF7', 100: '#F3F2EE', 200: '#E7E5DF', 300: '#D4D1C8' },
      },
      fontFamily: {
        sans: ['"Inter"', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', '"Hiragino Sans"', '"Noto Sans JP"', 'sans-serif'],
        jp: ['"Hiragino Sans"', '"Hiragino Kaku Gothic ProN"', '"Noto Sans JP"', '"Yu Gothic"', 'Meiryo', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
