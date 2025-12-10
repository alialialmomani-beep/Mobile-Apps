import formsPlugin from '@tailwindcss/forms'

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx,js,jsx}'],
  theme: {
    extend: {
      colors: {
        primary: '#1a365d',
        secondary: '#0d9488',
        accent: '#f59e0b',
        background: '#1f2937',
        success: '#10b981',
        warning: '#fbbf24',
        error: '#ef4444',
      },
      boxShadow: {
        glow: '0 0 25px rgba(13, 148, 136, 0.45)',
      },
    },
  },
  plugins: [formsPlugin],
}

