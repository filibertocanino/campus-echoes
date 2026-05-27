import { useLocale } from '~/composables/useLocale'
import { watch } from 'vue'

export default defineNuxtPlugin(() => {
  const { locale } = useLocale()
  // Sync html[lang] on every locale change
  watch(locale, (l) => {
    document.documentElement.lang = l
  }, { immediate: true })
})
