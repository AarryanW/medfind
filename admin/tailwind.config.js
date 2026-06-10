/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#f4fbf7',
          100: '#e7f7ee',
          500: '#10b981', // Emerald green for healthy, premium medical aesthetic
          600: '#059669',
          700: '#047857',
        },
        dark: {
          800: '#1e293b',
          900: '#0f172a',
          950: '#030712',
        }
      }
    },
  },
  plugins: [],
}
