/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        sand: {
          50: '#FAF8F4',
          100: '#F2EFE9',
          200: '#E6E0D6',
          300: '#D4CCC0',
        },
        tealbrand: {
          50: '#EFF7F8',
          100: '#D7EBEE',
          200: '#AED6DC',
          500: '#1D6B7D',
          600: '#145869',
          700: '#0F4C5C',
          800: '#0B3945',
          900: '#0C2229',
        },
        saffron: {
          50: '#FDF3EE',
          100: '#FAE2D5',
          400: '#EB885B',
          500: '#E06D3B',
          600: '#C85626',
        },
        ink: {
          900: '#182026',
          600: '#5C6770',
          400: '#8B949E',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['"Fraunces"', 'Georgia', 'serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(15, 76, 92, 0.04), 0 8px 24px -12px rgba(15, 76, 92, 0.12)',
        elevated: '0 12px 32px -12px rgba(12, 34, 41, 0.22)',
      },
      keyframes: {
        fadeUp: {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        pulseDot: {
          '0%, 80%, 100%': { transform: 'scale(0.6)', opacity: '0.4' },
          '40%': { transform: 'scale(1)', opacity: '1' },
        },
      },
      animation: {
        fadeUp: 'fadeUp 0.28s ease-out both',
        pulseDot: 'pulseDot 1.2s infinite ease-in-out',
      },
    },
  },
  plugins: [],
};
