import forms from '@tailwindcss/forms'

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: '#1a365d',
        secondary: '#0d9488',
        accent: '#f59e0b',
        background: '#1f2937',
        surface: '#111827',
        success: '#10b981',
        warning: '#fbbf24',
        error: '#ef4444',
      },
      fontFamily: {
        sans: ['"Inter"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        glow: '0 0 25px rgba(245, 158, 11, 0.35)',
      },
    },
  },
  plugins: [forms],
}

