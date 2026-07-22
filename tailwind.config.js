/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./App.tsx', './src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        // Emergency / SOS palette
        sos: {
          DEFAULT: '#E5342B', // alert red
          dark: '#B91C1C',
          light: '#FF6A5E',
        },
        ink: {
          DEFAULT: '#0B0F14', // near-black background
          soft: '#161C24',
          muted: '#232B36',
        },
        beacon: '#F5A524', // amber accent (en route / warning)
        safe: '#16A34A', // completed / success green
        cloud: '#F4F6F8', // light surface
      },
    },
  },
  plugins: [],
};
