import { ref, readonly } from 'vue'

export interface EpisodeSpace { space_id: string; human_label: string; campus_area: string; lat?: number | null; lon?: number | null }

const cached = ref<EpisodeSpace[]>([])
let loaded = false
let loadPromise: Promise<void> | null = null

export function useEpisodeSpaces() {
  const config = useRuntimeConfig()
  const apiBaseUrl = config.public.apiBaseUrl || 'http://localhost:8787'

  const load = (): Promise<void> => {
    if (loaded) return Promise.resolve()
    if (loadPromise) return loadPromise
    loadPromise = $fetch<EpisodeSpace[]>(`${apiBaseUrl}/episodes/spaces`)
      .then(data => { cached.value = data; loaded = true })
      .catch(() => { loadPromise = null })
    return loadPromise
  }

  const labelFor = (space_id: string): string =>
    cached.value.find(s => s.space_id === space_id)?.human_label ?? space_id

  const campusFor = (space_id: string): string =>
    cached.value.find(s => s.space_id === space_id)?.campus_area ?? ''

  const byCampus = (campus_area: string): EpisodeSpace[] =>
    cached.value.filter(s => s.campus_area === campus_area)

  const campuses = (): string[] =>
    [...new Set(cached.value.map(s => s.campus_area))].sort()

  return { spaces: readonly(cached), load, labelFor, campusFor, byCampus, campuses }
}
