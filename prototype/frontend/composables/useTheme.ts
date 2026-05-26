/**
 * useTheme - gestione del tema chiaro/scuro
 *
 * - Stato persistito in localStorage sotto la chiave `mita-theme`
 * - Default: preferenza di sistema (`prefers-color-scheme`)
 * - Imposta `document.documentElement.setAttribute('data-theme', ...)`
 * - Sicuro su SSR/SPA: la lettura del DOM avviene solo client-side
 */
import { ref, watch, onMounted, effectScope } from 'vue'

export type ColorTheme = 'light' | 'dark'

const STORAGE_KEY = 'mita-theme'

// Singleton state - condiviso tra tutti i componenti che usano il composable
const theme = ref<ColorTheme>('light')
let initialized = false
let watcherStarted = false

// Watcher module-level in uno scope detached: non legato al lifecycle di nessun componente.
// Deve partire dopo il primo mount (per avere window disponibile) ma non venire mai distrutto.
function ensureModuleWatcher() {
  if (watcherStarted || typeof window === 'undefined') return
  watcherStarted = true
  const scope = effectScope(true) // detached = non muore con i componenti
  scope.run(() => {
    watch(theme, (v) => {
      applyTheme(v)
      try { window.localStorage.setItem(STORAGE_KEY, v) } catch { /* ignore */ }
    })
  })
}

function readSystemPreference(): ColorTheme {
  if (typeof window === 'undefined' || !window.matchMedia) return 'light'
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

function readStoredTheme(): ColorTheme | null {
  if (typeof window === 'undefined') return null
  try {
    const v = window.localStorage.getItem(STORAGE_KEY)
    return v === 'light' || v === 'dark' ? v : null
  } catch {
    return null
  }
}

function applyTheme(value: ColorTheme) {
  if (typeof document === 'undefined') return
  document.documentElement.setAttribute('data-theme', value)
  // meta theme-color per la chrome del browser su mobile
  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta) {
    meta.setAttribute('content', value === 'dark' ? '#0f0f1c' : '#f6f4ee')
  }
}

function initOnce() {
  if (initialized) return
  initialized = true
  const stored = readStoredTheme()
  theme.value = stored ?? readSystemPreference()
  applyTheme(theme.value)

  // Se l'utente non ha mai scelto manualmente, segui i cambiamenti di sistema
  if (!stored && typeof window !== 'undefined' && window.matchMedia) {
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const handler = (e: MediaQueryListEvent) => {
      if (!readStoredTheme()) {
        theme.value = e.matches ? 'dark' : 'light'
      }
    }
    if (mq.addEventListener) mq.addEventListener('change', handler)
    else if ((mq as any).addListener) (mq as any).addListener(handler)
  }

  ensureModuleWatcher()
}

export function useTheme() {
  // Inizializza al primo mount client-side
  onMounted(initOnce)

  function toggleTheme() {
    theme.value = theme.value === 'dark' ? 'light' : 'dark'
  }

  function setTheme(value: ColorTheme) {
    theme.value = value
  }

  return { theme, toggleTheme, setTheme }
}
