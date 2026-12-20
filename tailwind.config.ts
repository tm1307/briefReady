import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        paper: 'var(--bg-paper)',
        sheet: 'var(--bg-sheet)',
        ink: 'var(--ink)',
        'ink-2': 'var(--ink-2)',
        rule: 'var(--rule)',
        confirmed: {
          ink: 'var(--confirmed-ink)',
          tint: 'var(--confirmed-tint)',
        },
        unclear: {
          ink: 'var(--unclear-ink)',
          tint: 'var(--unclear-tint)',
        },
        missing: {
          ink: 'var(--missing-ink)',
          tint: 'var(--missing-tint)',
        },
      },
      fontFamily: {
        serif: ['var(--font-newsreader)', 'Georgia', 'serif'],
        sans: ['var(--font-ibm-plex-sans)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-ibm-plex-mono)', 'monospace'],
      },
      borderRadius: {
        DEFAULT: '2px',
        sm: '2px',
      },
    },
  },
  plugins: [],
};

export default config;
