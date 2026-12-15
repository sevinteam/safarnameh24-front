import type { Config } from 'tailwindcss';

export default {
  darkMode: ['class'],
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  safelist: [
    {
      pattern:
        /(from|via|to)-(red|pink|purple|indigo|blue|cyan|teal|green|lime|yellow|amber|orange|rose)-(400|500|600)/,
    },
    {
      pattern: /bg-gradient-to-(r|l|t|b|tr|tl|br|bl)/,
    },
  ],
  theme: {
    extend: {
      fontSize: {
        cs06: '0.6rem',
        cs65: '0.65rem',
        cs07: '0.7rem',
        cs75: '0.75rem',
        cs08: '0.8rem',
        cs85: '0.85rem',
        cs09: '0.9rem',
        cs95: '0.95rem',
      },
      fontFamily: {
        sans: ['var(--font-sans)', 'IRANSansX', 'Tahoma', 'sans-serif'],
        inter: ['var(--font-inter)', 'sans-serif'],
        latin: ['Arial', 'sans-serif'],
      },
      colors: {
        'cs-red': '#F30F26',
        'cs-blue': '#4B5BCE',
        'cs-dark-blue': '#252525',
      },
      screens: {
        template: '1280px',
      },
      borderRadius: {
        'cs-10': '10px',
      },
      boxShadow: {
        light: '0 0.5rem 1rem rgba(0, 0, 0, 0.03)',
      },
      keyframes: {
        'caret-blink': {
          '0%,70%,100%': {
            opacity: '1',
          },
          '20%,50%': {
            opacity: '0',
          },
        },
        'accordion-down': {
          from: {
            height: '0',
          },
          to: {
            height: 'var(--radix-accordion-content-height)',
          },
        },
        'accordion-up': {
          from: {
            height: 'var(--radix-accordion-content-height)',
          },
          to: {
            height: '0',
          },
        },
      },
      animation: {
        'caret-blink': 'caret-blink 1.25s ease-out infinite',
        'accordion-down': 'accordion-down 0.3s ease-out',
        'accordion-up': 'accordion-up 0.3s ease-out',
      },
    },
  },
  plugins: [require('tailwindcss-animate')],
} satisfies Config;
