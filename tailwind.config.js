/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // Redesigned "Sunset Aurora" canvas & neutral tokens
        sand: {
          50: '#F6F7FB',
          100: '#ECEEF6',
          200: '#DDE1EE',
          300: '#C4CADD',
        },
        // Remapped to Deep Twilight Indigo for sleek, vibrant travel luxury
        tealbrand: {
          50: '#EEF2FF',
          100: '#E0E7FF',
          200: '#C7D2FE',
          500: '#4F46E5',
          600: '#4338CA',
          700: '#312E81',
          800: '#252164',
          900: '#0F0E26',
        },
        // Remapped to Sunset Coral-Rose accent for warm energy & high contrast
        saffron: {
          50: '#FFF1F2',
          100: '#FFE4E6',
          200: '#FECDD3',
          400: '#FB7185',
          500: '#F43F5E',
          600: '#E11D48',
        },
        aurora: {
          sky: '#0EA5E9',
          amber: '#F59E0B',
          emerald: '#10B981',
          violet: '#7C3AED',
        },
        ink: {
          900: '#12132A',
          600: '#505574',
          400: '#858AA6',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['"Fraunces"', 'Georgia', 'serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(18, 19, 42, 0.04), 0 10px 28px -14px rgba(49, 46, 129, 0.16)',
        elevated: '0 18px 42px -16px rgba(15, 14, 38, 0.28)',
        glow: '0 8px 24px -6px rgba(244, 63, 94, 0.38)',
        indigoGlow: '0 10px 26px -8px rgba(79, 70, 229, 0.38)',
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
        floatSlow: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-4px)' },
        },
      },
      animation: {
        fadeUp: 'fadeUp 0.28s ease-out both',
        pulseDot: 'pulseDot 1.2s infinite ease-in-out',
        floatSlow: 'floatSlow 4s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
