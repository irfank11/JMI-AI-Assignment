/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ink: {
          50: '#f4f5f7',
          100: '#e6e8ec',
          200: '#c7ccd6',
          300: '#9aa3b5',
          400: '#6b7590',
          500: '#4b5470',
          600: '#363e56',
          700: '#262c40',
          800: '#181d2b',
          900: '#0f1220',
          950: '#090b14',
        },
        amber: {
          400: '#f5b843',
          500: '#eea62e',
          600: '#d98d1a',
        },
        coral: {
          400: '#ef7c68',
          500: '#e35d45',
          600: '#c8452f',
        },
        sage: {
          400: '#6fbf94',
          500: '#4ea377',
          600: '#3a8560',
        },
      },
      fontFamily: {
        display: ['"Fraunces"', 'serif'],
        body: ['"Inter"', 'system-ui', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'monospace'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(15,18,32,0.04), 0 8px 24px -8px rgba(15,18,32,0.12)',
        pop: '0 2px 0 rgba(15,18,32,0.9)',
      },
      keyframes: {
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        blink: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0' },
        },
      },
      animation: {
        'fade-up': 'fade-up 0.35s ease-out both',
        blink: 'blink 1s step-start infinite',
      },
    },
  },
  plugins: [],
};
