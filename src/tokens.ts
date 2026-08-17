/**
 * The palette, by name, for the few places a colour has to be a *value* rather
 * than a class — animating an SVG stroke from leaf to ink, for instance, where
 * framer-motion needs something it can interpolate.
 *
 * These are the same values as `tailwind.config.ts`. Import from here rather
 * than writing a hex literal, so that "what colours exist" stays answerable by
 * reading one file.
 */
export const TOKENS = {
  sky: '#DCEAF2',
  cloud: '#FFFFFF',
  ink: '#1B3A4B',
  leaf: '#3E8E7E',
  sun: '#F2A03D',
  bloom: '#C05299',
  bloomDeep: '#A33A7C',
  mist: '#C3D6E0',
} as const
