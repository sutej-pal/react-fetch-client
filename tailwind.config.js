/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      colors: {
        primary: { DEFAULT: '#6366f1', hover: '#4f46e5' },
        secondary: '#a855f7',
        accent: '#ec4899',
        bg: 'var(--theme-bg)',
        surface: 'var(--theme-surface)',
        surfaceHover: '#334155',
        muted: 'var(--theme-muted)',
        fg: 'var(--theme-fg)',
        edge: 'var(--theme-edge)',
        card: 'var(--theme-card)',
        panel: 'var(--theme-panel)',
        'code-bg': 'var(--theme-code-bg)',
        'code-border': 'var(--theme-code-border)',
        'code-fg': 'var(--theme-code-fg)',
      },
      backgroundImage: {
        'premium-gradient': 'linear-gradient(135deg, #6366f1 0%, #a855f7 100%)',
        'delete-gradient': 'linear-gradient(135deg, #ef4444 0%, #b91c1c 100%)',
      },
      animation: {
        'border-spin': 'border-spin 2s linear infinite',
      },
      keyframes: {
        'border-spin': {
          '100%': { transform: 'rotate(360deg)' },
        },
      },
    },
  },
  plugins: [],
};
