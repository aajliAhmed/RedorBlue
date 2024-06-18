/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        void: '#09090B',
        surface: '#111115',
        elevated: '#18181D',
        crimson: {
          DEFAULT: '#EF4444',
          soft: '#F87171',
          deep: '#991B1B',
        },
        electric: {
          DEFAULT: '#3B82F6',
          soft: '#60A5FA',
          deep: '#1D4ED8',
        },
      },
      fontFamily: {
        display: ['"Space Grotesk"', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['"Space Grotesk"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      animation: {
        'pulse-slow': 'pulseSlow 3.6s ease-in-out infinite',
        'glow-red': 'glowRed 3.2s ease-in-out infinite',
        'glow-blue': 'glowBlue 3.2s ease-in-out infinite',
        'scan': 'scan 9s linear infinite',
      },
      keyframes: {
        pulseSlow: {
          '0%, 100%': { opacity: '0.55', transform: 'scale(1)' },
          '50%': { opacity: '0.95', transform: 'scale(1.02)' },
        },
        glowRed: {
          '0%, 100%': { boxShadow: '0 0 28px -6px rgba(239, 68, 68, 0.35), inset 0 0 24px -10px rgba(239, 68, 68, 0.25)' },
          '50%': { boxShadow: '0 0 48px -4px rgba(239, 68, 68, 0.6), inset 0 0 36px -8px rgba(239, 68, 68, 0.42)' },
        },
        glowBlue: {
          '0%, 100%': { boxShadow: '0 0 28px -6px rgba(59, 130, 246, 0.35), inset 0 0 24px -10px rgba(59, 130, 246, 0.25)' },
          '50%': { boxShadow: '0 0 48px -4px rgba(59, 130, 246, 0.6), inset 0 0 36px -8px rgba(59, 130, 246, 0.42)' },
        },
        scan: {
          '0%': { transform: 'translateY(-100%)' },
          '100%': { transform: 'translateY(100vh)' },
        },
      },
    },
  },
  plugins: [],
};
