import { THEMES, applyTheme } from './themes.js'

export const BACKGROUNDS = [
  { id: 'waves', name: 'Waves' },
  { id: 'ridge', name: 'Ridge' },
  { id: 'grid', name: 'Grid' },
  { id: 'dots', name: 'Dots' },
  { id: 'diagonal', name: 'Diagonal' },
  { id: 'glow', name: 'Glow' },
  { id: 'stars', name: 'Stars' },
  { id: 'checker', name: 'Checker' },
  { id: 'rings', name: 'Rings' },
  { id: 'plain', name: 'Plain' },
]

export const BG_EVENT = 'bg-theme-change'

export function applyBackground(id) {
  const valid = BACKGROUNDS.some((b) => b.id === id) ? id : 'waves'
  document.body.dataset.bg = valid
  try { localStorage.setItem('bg-theme', valid) } catch {}
  window.dispatchEvent(new CustomEvent(BG_EVENT, { detail: valid }))
  return valid
}

export function storedBackground() {
  try {
    const v = localStorage.getItem('bg-theme')
    return BACKGROUNDS.some((b) => b.id === v) ? v : 'waves'
  } catch { return 'waves' }
}

// Random accent + random background (never Plain). Applies and persists both.
export function randomizeLook() {
  const theme = THEMES[Math.floor(Math.random() * THEMES.length)]
  const pool = BACKGROUNDS.filter((b) => b.id !== 'plain')
  const bg = pool[Math.floor(Math.random() * pool.length)]
  applyTheme(theme.id)
  applyBackground(bg.id)
  return { theme, bg }
}
