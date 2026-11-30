/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        display: ['Baloo 2', 'sans-serif'],
        sans: ['Nunito', 'sans-serif'],
      },
      colors: {
        arc: {
          bg: '#ffffff',
          surface: '#dcebff',
          accent: '#1e6df7',
          ink: '#16335f',
          subtle: '#54709a',
        },
      },
    },
  },
  plugins: [],
}
