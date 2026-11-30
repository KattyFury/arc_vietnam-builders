/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        display: ['Space Grotesk', 'sans-serif'],
        sans: ['DM Sans', 'sans-serif'],
      },
      colors: {
        arc: {
          bg: '#0d1b2f',
          surface: '#1f2f44',
          accent: '#acc6e9',
          ink: '#f9faf3',
          subtle: '#94a3b8',
        },
      },
    },
  },
  plugins: [],
}
