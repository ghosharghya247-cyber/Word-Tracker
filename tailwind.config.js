/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans:  ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        serif: ['Lora', 'Georgia', 'ui-serif', 'serif'],
      },
      colors: {
        // Reading / parchment palette
        parchment: {
          50:  '#fdfaf4',
          100: '#faf4e6',
          200: '#f5e8cc',
          300: '#ead5a8',
          400: '#dbb87a',
          500: '#c89a52',
          600: '#a67c3a',
          700: '#855f2b',
          800: '#6a4b22',
          900: '#4d3418',
        },
        ink: {
          50:  '#f7f4f0',
          100: '#ece6de',
          200: '#d8ccbf',
          300: '#bfab96',
          400: '#a48870',
          500: '#8a6b55',
          600: '#735643',
          700: '#5c4234',
          800: '#3d2b22',
          900: '#1e1410',
        },
        brand: {
          50:  '#f0f4ff',
          100: '#e0e9ff',
          200: '#c7d7fe',
          300: '#a5b8fc',
          400: '#818cf8',
          500: '#6366f1',
          600: '#4f46e5',
          700: '#4338ca',
          800: '#3730a3',
          900: '#312e81',
        },
      },
      backgroundImage: {
        'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
        'gradient-conic':
          'conic-gradient(from 180deg at 50% 50%, var(--tw-gradient-stops))',
        'paper': "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='4' height='4'%3E%3Crect width='4' height='4' fill='%23faf4e6'/%3E%3Ccircle cx='1' cy='1' r='0.5' fill='%23ead5a8' opacity='0.3'/%3E%3C/svg%3E\")",
      },
      animation: {
        'fade-in': 'fadeIn 0.4s ease-out',
        'slide-up': 'slideUp 0.35s ease-out',
        'shimmer': 'shimmer 1.5s infinite',
      },
      keyframes: {
        fadeIn:  { '0%': { opacity: '0' }, '100%': { opacity: '1' } },
        slideUp: { '0%': { opacity: '0', transform: 'translateY(8px)' }, '100%': { opacity: '1', transform: 'translateY(0)' } },
        shimmer: { '0%': { backgroundPosition: '-200% 0' }, '100%': { backgroundPosition: '200% 0' } },
      },
      boxShadow: {
        'warm-sm': '0 1px 3px 0 rgba(100, 65, 30, 0.08), 0 1px 2px -1px rgba(100, 65, 30, 0.06)',
        'warm':    '0 4px 6px -1px rgba(100, 65, 30, 0.1), 0 2px 4px -2px rgba(100, 65, 30, 0.07)',
        'warm-md': '0 10px 15px -3px rgba(100, 65, 30, 0.12), 0 4px 6px -4px rgba(100, 65, 30, 0.08)',
        'warm-lg': '0 20px 25px -5px rgba(100, 65, 30, 0.15), 0 8px 10px -6px rgba(100, 65, 30, 0.1)',
      },
    },
  },
  plugins: [],
}
