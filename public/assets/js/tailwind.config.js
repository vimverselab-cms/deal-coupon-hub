/* Tailwind CDN tokens. Colours map to the CSS variables in assets/css/style.css (light in :root, dark in html.dark). */
tailwind.config = {
  darkMode: 'class',
  theme: {
    container: {
      center: true,
      padding: { DEFAULT: '1rem', sm: '1.5rem', lg: '2rem' },
      screens: { sm: '640px', md: '768px', lg: '1024px', xl: '1280px', '2xl': '1320px' }
    },
    extend: {
      colors: {
        bg: 'var(--bg)', surface: 'var(--surface)', 'surface-2': 'var(--surface-2)', 'surface-3': 'var(--surface-3)',
        ink: 'var(--text)', soft: 'var(--text-soft)', muted: 'var(--muted)', line: 'var(--border)',
        primary: 'var(--primary)', 'primary-ink': 'var(--primary-ink)', tomato: 'var(--tomato)', accent: 'var(--accent)',
        leaf: 'var(--leaf)', 'leaf-ink': 'var(--leaf-ink)', sun: 'var(--sun)', panel: 'var(--ink-panel)', danger: 'var(--danger)'
      },
      fontFamily: {
        display: ['Rubik', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        sans: ['"Work Sans"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['"Courier Prime"', 'ui-monospace', 'monospace']
      },
      borderRadius: { stub: '10px', card: '18px' },
      boxShadow: { soft: 'var(--shadow-md)', lift: 'var(--shadow-lg)' }
    }
  }
};
