/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#F5F0FC',
          100: '#EDE5F9',
          200: '#DDD0F4',
          300: '#C4ADEB',
          400: '#A582DE',
          500: '#7C4DFF',
          600: '#5B21B6',
          700: '#4E1994',
          800: '#3F1378',
          900: '#2E0D59',
          950: '#1D063B',
        }
      },
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'SF Pro Text', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      boxShadow: {
        'card': '0 1px 2px rgba(17, 24, 39, 0.04)',
        'nav': '0 -1px 0 rgba(229, 231, 235, 0.9)',
      }
    },
  },
  plugins: [],
}
