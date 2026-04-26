/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        /* Primary Colors */
        'primary-dark': '#0B0E11',
        'primary-darker': '#111318',
        'primary-yellow': '#F3BA2F',
        'binance-yellow': '#F0B90B',
        
        /* Surface Colors */
        'surface-0': '#0B0E11',
        'surface-1': '#1B1D23',
        'surface-2': '#222531',
        'surface-3': '#2A2D35',
        'surface-hover': '#323844',
        
        /* Text Colors */
        'text-primary': '#E9E9E9',
        'text-secondary': '#A9AAB3',
        'text-tertiary': '#8E8E99',
        'text-disabled': '#6B6E7A',
        
        /* Accent Colors */
        'accent-yellow': '#F3BA2F',
        'accent-green': '#0ECB81',
        'accent-red': '#F6465D',
        'accent-blue': '#2979F0',
        
        /* Border Colors */
        'border-primary': '#3F434F',
        'border-secondary': '#363A45',
        'border-subtle': '#2A2D35',
        
        /* Semantic */
        'success': '#0ECB81',
        'warning': '#F0B90B',
        'danger': '#F6465D',
        'info': '#2979F0',
      },
      
      fontSize: {
        /* Compact sizing for professional appearance */
        'xs': ['11px', { lineHeight: '1.3', letterSpacing: '0' }],
        'sm': ['12px', { lineHeight: '1.4', letterSpacing: '0' }],
        'base': ['13px', { lineHeight: '1.4', letterSpacing: '0' }],
        'md': ['14px', { lineHeight: '1.5', letterSpacing: '0' }],
        'lg': ['15px', { lineHeight: '1.5', letterSpacing: '0.2px' }],
        'xl': ['16px', { lineHeight: '1.6', letterSpacing: '0.2px' }],
        '2xl': ['18px', { lineHeight: '1.6', letterSpacing: '0' }],
        '3xl': ['20px', { lineHeight: '1.6', letterSpacing: '0' }],
        '4xl': ['24px', { lineHeight: '1.4', letterSpacing: '-0.5px' }],
      },
      
      fontWeight: {
        regular: '400',
        medium: '500',
        semibold: '600',
        bold: '700',
      },
      
      spacing: {
        '0.5': '2px',
        '1': '4px',
        '1.5': '6px',
        '2': '8px',
        '2.5': '10px',
        '3': '12px',
        '3.5': '14px',
        '4': '16px',
        '5': '20px',
        '6': '24px',
        '7': '28px',
        '8': '32px',
      },
      
      borderRadius: {
        'xs': '2px',
        'sm': '4px',
        'md': '6px',
        'lg': '8px',
        'xl': '12px',
        '2xl': '16px',
      },
      
      boxShadow: {
        'xs': '0 1px 2px rgba(0, 0, 0, 0.05)',
        'sm': '0 2px 4px rgba(0, 0, 0, 0.1)',
        'md': '0 4px 8px rgba(0, 0, 0, 0.15)',
        'lg': '0 8px 16px rgba(0, 0, 0, 0.2)',
        'xl': '0 12px 24px rgba(0, 0, 0, 0.25)',
        '2xl': '0 16px 32px rgba(0, 0, 0, 0.3)',
      },
      
      transitionTimingFunction: {
        'smooth': 'cubic-bezier(0.16, 1, 0.3, 1)',
        'ease-in-out': 'cubic-bezier(0.4, 0, 0.2, 1)',
      },
    },
  },
  plugins: [],
}


