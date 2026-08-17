import type { Config } from 'tailwindcss'

/**
 * The palette is the product's vocabulary. Every colour below means one thing.
 * `bloom` is the strictest: it may only ever describe "Eric loved this".
 * Never write an arbitrary hex value in JSX — if a colour is not in here, it is not in the product.
 */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        sky: '#DCEAF2', // page wash, the air the map lives in
        cloud: '#FFFFFF', // node and card surfaces
        ink: '#1B3A4B', // all text, all edges. never pure black
        leaf: '#3E8E7E', // growth: new branches, expanding nodes
        sun: '#F2A03D', // the single primary action on any state
        bloom: '#C05299', // selection / loved state ONLY
        'bloom-deep': '#A33A7C', // bloom used behind text, for AA contrast
        mist: '#C3D6E0', // inactive edges, dividers, been-here rings
      },
      fontFamily: {
        // Display: state headlines and Eric's name only.
        display: ['"Baloo 2"', 'ui-rounded', 'system-ui', 'sans-serif'],
        // Body + UI: Braille Institute's low-vision face. For this user, legibility is the product.
        body: ['"Atkinson Hyperlegible"', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        // Hard floor of 17px. There is deliberately no size below this in the scale.
        helper: ['17px', { lineHeight: '1.6' }],
        base: ['19px', { lineHeight: '1.6' }],
        lead: ['21px', { lineHeight: '1.5' }],
        node: ['20px', { lineHeight: '1.25' }],
        title: ['24px', { lineHeight: '1.3' }],
        headline: ['34px', { lineHeight: '1.15' }],
        'headline-lg': ['44px', { lineHeight: '1.1' }],
      },
      maxWidth: {
        measure: '60ch',
      },
      spacing: {
        tap: '56px', // minimum tap target
        'tap-lg': '64px', // preferred tap target
      },
      boxShadow: {
        node: '0 2px 0 0 #C3D6E0',
        lift: '0 8px 20px -6px rgba(27, 58, 75, 0.28)',
        card: '0 3px 0 0 #C3D6E0',
        panel: '0 -6px 24px -8px rgba(27, 58, 75, 0.25)',
      },
      keyframes: {
        'ring-out': {
          '0%': { transform: 'scale(1)', opacity: '0.75' },
          '100%': { transform: 'scale(1.7)', opacity: '0' },
        },
        'breathe': {
          '0%, 100%': { transform: 'scale(1)' },
          '50%': { transform: 'scale(1.045)' },
        },
        'hint-pulse': {
          '0%, 100%': { boxShadow: '0 0 0 0 rgba(62, 142, 126, 0)' },
          '50%': { boxShadow: '0 0 0 10px rgba(62, 142, 126, 0.35)' },
        },
      },
      animation: {
        'ring-out': 'ring-out 1.6s ease-out infinite',
        breathe: 'breathe 1.6s ease-in-out infinite',
        'hint-pulse': 'hint-pulse 1.4s ease-in-out infinite',
      },
    },
  },
  plugins: [],
} satisfies Config
