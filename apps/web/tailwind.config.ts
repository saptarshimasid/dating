import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: ['selector', '[data-theme="dark"]'],
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        bg: 'rgb(var(--bg-rgb) / <alpha-value>)',
        surface: 'rgb(var(--surface-rgb) / <alpha-value>)',
        'surface-2': 'rgb(var(--surface-2-rgb) / <alpha-value>)',
        ink: 'rgb(var(--ink-rgb) / <alpha-value>)',
        primary: '#A855F7',
        secondary: '#EC4899',
        accent: '#FB7185',
        muted: 'rgb(var(--muted-rgb) / <alpha-value>)',
        success: '#34D399',
        warning: '#FBBF24',
      },
      fontFamily: {
        display: ['var(--font-sora)', 'sans-serif'],
        sans: ['var(--font-inter)', 'sans-serif'],
        serif: ['var(--font-playfair)', 'serif'],
      },
      backgroundImage: {
        'vybe-gradient': 'linear-gradient(135deg, #A855F7 0%, #EC4899 60%, #FB7185 100%)',
        'midnight-glow':
          'radial-gradient(60% 50% at 50% 0%, rgba(168,85,247,0.22) 0%, rgba(236,72,153,0.08) 45%, rgba(9,8,18,0) 100%)',
      },
      animation: {
        'float-slow': 'floatSlow 7s ease-in-out infinite',
        'float-delay': 'floatSlow 9s ease-in-out 1.5s infinite',
        'pulse-soft': 'pulseSoft 3s ease-in-out infinite',
        'shimmer-slow': 'shimmerSlow 6s ease-in-out infinite',
      },
      keyframes: {
        floatSlow: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-14px)' },
        },
        pulseSoft: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.55' },
        },
        shimmerSlow: {
          '0%': { backgroundPosition: '0% 50%' },
          '50%': { backgroundPosition: '100% 50%' },
          '100%': { backgroundPosition: '0% 50%' },
        },
      },
    },
  },
  plugins: [],
};

export default config;
