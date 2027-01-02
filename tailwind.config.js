/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // Brand-new High-Contrast Dark Luxury "Obsidian × Emerald × Solar Amber" theme
        // Base canvas & elevated surfaces (re-mapped cleanly across existing semantic tokens)
        sand: {
          50: '#090D12',   // Deep obsidian canvas
          100: '#141D28',  // Elevated subtle surface
          200: '#243242',  // Crisp hairline border / divider
          300: '#37495E',  // Stronger hover border
        },
        // Primary cool brand accent: Vivid Emerald
        tealbrand: {
          50: '#0B2B25',
          100: '#0E3F35',
          200: '#126352',
          500: '#10B981',  // Luminous Emerald
          600: '#059669',
          700: '#047857',
          800: '#065F46',
          900: '#060A0F',  // Command-center obsidian
        },
        // Primary warm energy accent: Electric Solar Orange / Amber
        saffron: {
          50: '#2A180E',
          100: '#3E2212',
          200: '#6A3617',
          400: '#FB923C',
          500: '#FF6B2C',  // Electric Tangerine
          600: '#EA580C',
        },
        // Crisp high-contrast ink tokens for dark luxury legibility (WCAG AA+)
        ink: {
          900: '#F5F8FC',  // Crisp primary text (>15:1 contrast)
          600: '#9EB0C6',  // Clean secondary text (>7:1 contrast)
          400: '#6E829A',  // Muted meta labels
        },
        // White token override is NOT done — we style surfaces directly with clean dark classes below!
        surface: {
          card: '#111822',
          raised: '#17212E',
          glass: 'rgba(17, 24, 34, 0.78)',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['"Fraunces"', 'Georgia', 'serif'],
      },
      boxShadow: {
        card: '0 2px 6px rgba(0, 0, 0, 0.35), 0 18px 40px -20px rgba(0, 0, 0, 0.75)',
        elevated: '0 24px 60px -18px rgba(0, 0, 0, 0.85)',
        glow: '0 10px 30px -8px rgba(255, 107, 44, 0.5)',
        emeraldGlow: '0 10px 30px -8px rgba(16, 185, 129, 0.45)',
      },
      keyframes: {
        fadeUp: {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        pulseDot: {
          '0%, 80%, 100%': { transform: 'scale(0.6)', opacity: '0.4' },
          '40%': { transform: 'scale(1)', opacity: '1' },
        },
        floatSlow: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-5px)' },
        },
        shimmer: {
          '0%': { transform: 'translateX(-120%)' },
          '100%': { transform: 'translateX(120%)' },
        },
      },
      animation: {
        fadeUp: 'fadeUp 0.3s cubic-bezier(0.22, 1, 0.36, 1) both',
        pulseDot: 'pulseDot 1.2s infinite ease-in-out',
        floatSlow: 'floatSlow 4s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
