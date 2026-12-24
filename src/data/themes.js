export const THEMES = [
  { id: 'crimson', name: 'Crimson', color: '#ff4655' },
  { id: 'sky', name: 'Sky', color: '#7dd3fc' },
  { id: 'void', name: 'Void', color: '#c084fc' },
  { id: 'jade', name: 'Jade', color: '#2dd4bf' },
  { id: 'ember', name: 'Ember', color: '#fb923c' },
  { id: 'shadow', name: 'Shadow', color: '#818cf8' },
  { id: 'spark', name: 'Spark', color: '#facc15' },
]
export const THEME_EVENT = 'theme-change'

export function applyTheme(id) {
  document.body.dataset.theme = id
  try { localStorage.setItem('theme2', id) } catch {}
  window.dispatchEvent(new CustomEvent(THEME_EVENT, { detail: id }))
}
export function storedTheme() {
  try { return localStorage.getItem('theme2') || 'crimson' } catch { return 'crimson' }
}
