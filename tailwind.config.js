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
        /* Minimal grayscale palette */

        primary: {
          DEFAULT: 'var(--theme-primary)',
          hover: 'var(--theme-primary-hover)',
        },

        secondary: 'var(--theme-secondary)',
        accent: 'var(--theme-accent)',

        bg: 'var(--theme-bg)',
        surface: 'var(--theme-surface)',

        surfaceHover: '#262626',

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
        /* Very subtle monochrome gradients */

        'premium-gradient':
          'linear-gradient(135deg, rgba(255,255,255,0.06) 0%, rgba(255,255,255,0.02) 100%)',

        'delete-gradient': 'linear-gradient(135deg, #404040 0%, #171717 100%)',
      },

      animation: {
        'border-spin': 'border-spin 2s linear infinite',
      },

      keyframes: {
        'border-spin': {
          '100%': {
            transform: 'rotate(360deg)',
          },
        },
      },

      boxShadow: {
        soft: '0 1px 2px rgba(0,0,0,0.08)',
        card: '0 4px 20px rgba(0,0,0,0.12)',
      },

      borderRadius: {
        xl: '1rem',
        '2xl': '1.25rem',
      },
    },
  },

  plugins: [],
};
