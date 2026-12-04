/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // AcadeMe's ocean palette replaces the inherited indigo system across the app.
        indigo: {
          50: '#edfcfb',
          100: '#d0f7f4',
          200: '#a5eee8',
          300: '#70dfd7',
          400: '#35c3be',
          500: '#119f9e',
          600: '#0b7f83',
          700: '#0c656c',
          800: '#0d5059',
          900: '#103f49',
          950: '#062a34',
        },
        academy: {
          navy: '#09243a',
          ink: '#102a43',
          gold: '#f4b860',
          coral: '#f07b61',
          mist: '#f4f8fb',
        },
        mono: {
          white: '#ffffff',
          light: '#bebebe',
          mid: '#767676',
          dark: '#383838',
          black: '#000000',
          50: '#f9f9f9',
          100: '#f0f0f0',
          200: '#e0e0e0',
          300: '#bebebe',
          400: '#999999',
          500: '#767676',
          600: '#555555',
          700: '#383838',
          800: '#222222',
          900: '#111111',
          950: '#000000',
        }
      },
    },
  },
  plugins: [],
}
