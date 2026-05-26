const cache = ref<Record<string, string>>({})
let loaded = false
let loadPromise: Promise<void> | null = null

export function useEpisodeTitles() {
  const config = useRuntimeConfig()
  const apiBaseUrl = config.public.apiBaseUrl || 'http://localhost:8787'

  const load = (): Promise<void> => {
    if (loaded) return Promise.resolve()
    if (loadPromise) return loadPromise
    loadPromise = $fetch<{ id: string; title: string }[]>(`${apiBaseUrl}/episodes/titles`)
      .then(data => {
        const map: Record<string, string> = {}
        for (const { id, title } of data) map[id] = title
        cache.value = map
        loaded = true
      })
      .catch(() => { loadPromise = null })
    return loadPromise
  }

  const titleFor = (episodeId: string): string | null => cache.value[episodeId] ?? null

  return { load, titleFor }
}
