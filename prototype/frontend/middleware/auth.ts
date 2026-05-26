export default defineNuxtRouteMiddleware(async (to) => {
  if (import.meta.server) return

  const session = localStorage.getItem('mita_session')
  if (!session) {
    return navigateTo(`/?next=${encodeURIComponent(to.path)}`)
  }

  const config = useRuntimeConfig()
  const baseUrl = config.public.apiBaseUrl
  // Dev senza backend configurato: lascia passare
  if (!baseUrl) return

  try {
    const data = await $fetch<{ ok: boolean }>(`${baseUrl}/auth/check?session=${session}`)
    if (!data?.ok) {
      localStorage.removeItem('mita_session')
      return navigateTo(`/?next=${encodeURIComponent(to.path)}`)
    }
  } catch {
    // Errore di rete (Railway cold-start, timeout): non cancellare la sessione,
    // lascia passare. L'utente viene espulso solo se il backend risponde ok:false.
  }
})
