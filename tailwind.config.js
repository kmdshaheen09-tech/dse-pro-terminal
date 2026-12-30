/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        base: {
          950: '#05090f',
          900: '#080e19',
          850: '#0b1321',
          800: '#101b2d',
          700: '#18263c',
          600: '#22334c',
        },
        up: '#16c784',
        down: '#ea3943',
        accent: '#38bdf8',
        gold: '#f5b942',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'Segoe UI', 'sans-serif'],
        mono: ['JetBrains Mono', 'SFMono-Regular', 'Consolas', 'monospace'],
      },
      boxShadow: {
        panel: '0 8px 30px rgba(0,0,0,.28)',
      },
    },
  },
  plugins: [],
};
