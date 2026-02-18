/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // ============================================
        // VallNotes Design System v4 - Tokens Oficiais
        // ============================================
        
        // Superfície
        'vn-bg': {
          app: 'var(--bg-app)',
          sidebar: 'var(--bg-sidebar)',
          canvas: 'var(--bg-canvas)',
          card: 'var(--bg-card)',
          hover: 'var(--bg-hover)',
          active: 'var(--bg-active)',
          input: 'var(--bg-input)',
        },
        
        // Texto
        'vn-text': {
          1: 'var(--tx-1)',
          2: 'var(--tx-2)',
          3: 'var(--tx-3)',
          4: 'var(--tx-4)',
        },
        
        // Bordas
        'vn-border': {
          subtle: 'var(--bd-subtle)',
          DEFAULT: 'var(--bd-default)',
          strong: 'var(--bd-strong)',
          focus: 'var(--bd-focus)',
        },
        
        // CTA (Botão Primário)
        'vn-cta': {
          DEFAULT: 'var(--cta-bg)',
          hover: 'var(--cta-bg-hover)',
          text: 'var(--cta-text)',
        },
        
        // Botão Secundário
        'vn-btn-sec': {
          bg: 'var(--btn-sec-bg)',
          'bg-hover': 'var(--btn-sec-bg-hover)',
          border: 'var(--btn-sec-border)',
          text: 'var(--btn-sec-text)',
        },
        
        // Status de Work Item
        'vn-status': {
          backlog: 'var(--s-backlog)',
          todo: 'var(--s-todo)',
          progress: 'var(--s-progress)',
          done: 'var(--s-done)',
          cancelled: 'var(--s-cancelled)',
        },
        
        // Prioridade
        'vn-priority': {
          urgent: 'var(--p-urgent)',
          high: 'var(--p-high)',
          medium: 'var(--p-medium)',
          low: 'var(--p-low)',
          none: 'var(--p-none)',
        },
        
        // Status de Módulo
        'vn-mod': {
          planned: 'var(--mod-planned)',
          backlog: 'var(--mod-backlog)',
          progress: 'var(--mod-progress)',
          completed: 'var(--mod-completed)',
        },
        
        // Accents
        'vn-accent': {
          blue: 'var(--blue)',
          teal: 'var(--teal)',
          orange: 'var(--orange)',
          red: 'var(--red)',
          amber: 'var(--amber)',
          green: 'var(--green)',
        },
        
        // ============================================
        // Cores Legadas (deprecated - usar vn-*)
        // ============================================
        plane: {
          bg: {
            primary: 'var(--bg-app)',
            secondary: 'var(--bg-card)',
            tertiary: 'var(--bg-hover)',
            quaternary: 'var(--bd-strong)',
          },
          text: {
            primary: 'var(--tx-1)',
            secondary: 'var(--tx-2)',
            tertiary: 'var(--tx-3)',
            disabled: 'var(--tx-4)',
          },
          border: {
            DEFAULT: 'var(--bd-default)',
            light: 'var(--bd-strong)',
            hover: 'var(--bd-focus)',
          },
          accent: {
            blue: 'var(--blue)',
            'blue-hover': 'var(--cta-bg-hover)',
            green: 'var(--green)',
            yellow: 'var(--amber)',
            red: 'var(--red)',
            orange: 'var(--orange)',
          }
        },
        
        // Notion (deprecated)
        notion: {
          bg: '#ffffff',
          'bg-dark': '#191919',
          sidebar: '#f7f6f3',
          'sidebar-dark': '#202020',
          hover: '#efefef',
          'hover-dark': '#2a2a2a',
          text: '#37352f',
          'text-dark': '#e3e2e0',
          gray: '#9ca3af',
          'gray-dark': '#6b7280',
          link: '#2eaadc',
          'link-hover': '#1e9ad0',
        }
      },
      
      fontFamily: {
        sans: ['Geist', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['Geist Mono', 'JetBrains Mono', 'Fira Code', 'monospace'],
      },
      
      spacing: {
        '1': '4px',
        '2': '8px',
        '3': '12px',
        '4': '16px',
        '5': '20px',
        '6': '24px',
        '8': '32px',
        '10': '40px',
        '12': '48px',
      },
      
      borderRadius: {
        'xs': '3px',
        'sm': '5px',
        'md': '6px',
        'lg': '8px',
        'xl': '12px',
        'full': '9999px',
      },
      
      boxShadow: {
        'sm': '0 1px 4px rgba(0,0,0,0.5)',
        'md': '0 4px 20px rgba(0,0,0,0.6)',
        'lg': '0 8px 40px rgba(0,0,0,0.7)',
        'focus': '0 0 0 2px rgba(30,94,243,0.4)',
      },
      
      animation: {
        'fade-in': 'fadeIn 150ms ease-out',
        'slide-in': 'slideIn 200ms ease-out',
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      },
      
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideIn: {
          '0%': { transform: 'translateY(-10px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
      },
    },
  },
  darkMode: 'class',
  plugins: [
    require('@tailwindcss/typography'),
  ],
}
