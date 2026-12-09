/**
 * Light, dark, or the system setting.
 *
 * Shares next-themes' storage key and its `.dark` class, so the public pages
 * and the signed-in app agree on one preference. 'system' follows the phone
 * rather than freezing the choice at page load.
 */
const KEY = 'theme';
export const THEMES = ['system', 'light', 'dark'];

export function getTheme() {
  try {
    const v = localStorage.getItem(KEY);
    return THEMES.includes(v) ? v : 'system';
  } catch { return 'system'; }
}

export function applyTheme(theme) {
  const value = THEMES.includes(theme) ? theme : 'system';
  const dark = value === 'dark' ||
    (value === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.classList.toggle('dark', dark);
  try { localStorage.setItem(KEY, value); } catch { /* preference is not critical */ }
  return value;
}

export function initTheme() { applyTheme(getTheme()); }
