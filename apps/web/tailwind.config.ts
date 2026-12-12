import type { Config } from 'tailwindcss';

export default {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ivory: '#FFFBF8', cream: '#FBF4EA', blush: { DEFAULT: '#F8E8ED', deep: '#F1D3DD' },
        rose: { DEFAULT: '#D88AA5', deep: '#B9486E', soft: '#EBB9CA' },
        ruby: '#C2263F', gold: { DEFAULT: '#B8935A', soft: '#E4D2AE' }, ink: { DEFAULT: '#3A2830', soft: '#6F5660' },
      },
      fontFamily: {
        display: ['"Fraunces Variable"', 'Georgia', 'serif'],
        sans: ['"Figtree Variable"', 'system-ui', 'sans-serif'],
      },
      borderRadius: { xl2: '1.25rem', xl3: '1.75rem' },
      boxShadow: {
        soft: '0 1px 2px rgba(58,40,48,.05), 0 8px 24px -8px rgba(185,72,110,.18)',
        lift: '0 2px 4px rgba(58,40,48,.06), 0 20px 40px -12px rgba(185,72,110,.28)',
      },
    },
  },
  plugins: [],
} satisfies Config;
