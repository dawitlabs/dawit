// @ts-nocheck
// Theme colors shared by every canvas glass control; light/dark match the hero slider.
export type GlassThemeName = 'light' | 'dark'

export type GlassTokens = {
  /** Page color the glass refracts where nothing is drawn beneath it. */
  surface: string
  track: string
  accent: string
  accentDeep: string
  frostCenter: string
  frostEdge: string
  text: string
  textMuted: string
  well: string
}

export const glassTokens: Record<GlassThemeName, GlassTokens> = {
  light: {
    surface: '#e5ddd4',
    track: '#cfc4b8',
    accent: '#c2410c',
    accentDeep: '#9a3412',
    frostCenter: '#fffdf9',
    frostEdge: '#ede6de',
    text: '#211a16',
    textMuted: '#706259',
    well: 'rgba(0, 0, 0, 0.055)',
  },
  dark: {
    surface: '#1c1917',
    track: '#352d27',
    accent: '#c2410c',
    accentDeep: '#9a3412',
    frostCenter: '#28211d',
    frostEdge: '#1c1917',
    text: '#faf7f2',
    textMuted: '#b5a89d',
    well: 'rgba(255, 255, 255, 0.06)',
  },
}

export function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '')
  const n = parseInt(h.length === 3 ? h.replace(/./g, '$&$&') : h.slice(0, 6), 16)
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]
}
