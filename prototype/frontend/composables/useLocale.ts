import { ref, readonly } from 'vue'
import en from '~/locales/en.json'
import it from '~/locales/it.json'

export type Locale = 'en' | 'it'
type LocaleDict = typeof en

const locales: Record<Locale, LocaleDict> = { en, it }

const locale = ref<Locale>('en')

// Init from localStorage once on module load (client-only app)
if (typeof window !== 'undefined') {
  const stored = localStorage.getItem('mita_locale') as Locale | null
  if (stored === 'en' || stored === 'it') locale.value = stored
}

export function useLocale() {
  const setLocale = (l: Locale) => {
    locale.value = l
    if (typeof window !== 'undefined') localStorage.setItem('mita_locale', l)
    if (typeof document !== 'undefined') document.documentElement.lang = l
  }

  const t = (key: keyof LocaleDict, vars?: Record<string, string | number>): string => {
    let str = (locales[locale.value]?.[key] ?? locales.en[key] ?? key) as string
    if (vars) {
      for (const [k, v] of Object.entries(vars)) {
        str = str.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v))
      }
    }
    return str
  }

  return { locale: readonly(locale), setLocale, t }
}
