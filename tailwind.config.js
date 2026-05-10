/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        pitch: {
          bg: '#0a1f0a',
          surface: '#0f2d0f',
          card: '#1a3d1a',
          green: '#22c55e',
          gold: '#fbbf24',
          red: '#ef4444',
          text: '#f0fdf4',
        },
      },
      fontFamily: {
        sans: ['DM Sans', 'system-ui', 'sans-serif'],
        display: ['Playfair Display', 'serif'],
      },
      boxShadow: {
        neon: '0 0 24px rgba(34, 197, 94, 0.32)',
        gold: '0 0 24px rgba(251, 191, 36, 0.24)',
      },
      animation: {
        float: 'float 8s ease-in-out infinite',
        pulseVote: 'pulseVote 1.5s ease-in-out infinite',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translate3d(0, 0, 0)' },
          '50%': { transform: 'translate3d(0, -12px, 0)' },
        },
        pulseVote: {
          '0%, 100%': { boxShadow: '0 0 0 0 rgba(34, 197, 94, 0.45)' },
          '50%': { boxShadow: '0 0 0 10px rgba(34, 197, 94, 0)' },
        },
      },
    },
  },
  plugins: [],
};
