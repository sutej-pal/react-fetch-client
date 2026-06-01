/** @type {import('tailwindcss').Config} */

module.exports = {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],

  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      colors: {
        primary: { DEFAULT: 'var(--theme-primary)', hover: 'var(--theme-primary-hover)' },
        secondary: 'var(--theme-secondary)',
        accent: 'var(--theme-accent)',
        bg: 'var(--theme-bg)',
        surface: 'var(--theme-surface)',
        surfaceHover: 'color-mix(in srgb, var(--theme-panel) 85%, var(--theme-primary) 15%)',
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
        'premium-gradient':
          'linear-gradient(135deg, var(--theme-primary) 0%, var(--theme-secondary) 50%, var(--theme-accent) 100%)',
        'flaro-mesh':
          'radial-gradient(ellipse 90% 55% at 15% -5%, var(--theme-glow-1), transparent 55%), radial-gradient(ellipse 70% 45% at 95% 5%, var(--theme-glow-2), transparent 50%)',
        'delete-gradient': 'linear-gradient(135deg, #ef4444 0%, #b91c1c 100%)',
      },
      boxShadow: {
        glass: 'var(--theme-shadow-glass)',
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
