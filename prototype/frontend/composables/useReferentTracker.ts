// AD-07: ReferentTracker multidimensionale.
// spatial e episode: persistenti fino a clear() esplicito (nessun TTL).
// temporal: 2min (decade estratta dalla query vocale).

import { reactive, computed, readonly } from 'vue'

export interface SpatialAxis { space_id?: string; campus_area?: string; human_label: string; ttl_ms: number; set_at: number }
export interface TemporalAxis { year_from?: number, year_to?: number, ttl_ms: number, set_at: number }
export interface EpisodeAxis { episode_id: string, ttl_ms: number, set_at: number }

export interface ReferentState {
  spatial: SpatialAxis | null
  temporal: TemporalAxis | null
  episode: EpisodeAxis | null
}

const TTL = {
  spatial: Number.MAX_SAFE_INTEGER,
  temporal: 2 * 60 * 1000,
  episode: Number.MAX_SAFE_INTEGER,
}

const state = reactive<ReferentState>({
  spatial: null,
  temporal: null,
  episode: null,
})

const isFresh = <T extends { set_at: number, ttl_ms: number }>(axis: T | null): boolean => {
  if (!axis) return false
  return Date.now() - axis.set_at < axis.ttl_ms
}

export function useReferentTracker() {
  const fresh = computed<ReferentState>(() => ({
    spatial: isFresh(state.spatial) ? state.spatial : null,
    temporal: isFresh(state.temporal) ? state.temporal : null,
    episode: isFresh(state.episode) ? state.episode : null,
  }))

  const setSpatial = (space_id: string, human_label?: string, campus_area?: string) => {
    state.spatial = { space_id, human_label: human_label ?? space_id, campus_area, ttl_ms: TTL.spatial, set_at: Date.now() }
  }

  const setCampus = (campus_area: string) => {
    state.spatial = { campus_area, human_label: campus_area, ttl_ms: TTL.spatial, set_at: Date.now() }
  }

  const setTemporal = (range: { year_from?: number, year_to?: number }) => {
    state.temporal = { ...range, ttl_ms: TTL.temporal, set_at: Date.now() }
  }

  const setEpisode = (episode_id: string) => {
    state.episode = { episode_id, ttl_ms: TTL.episode, set_at: Date.now() }
  }

  const clear = (axis?: keyof ReferentState) => {
    if (axis) {
      state[axis] = null
    }
    else {
      state.spatial = null
      state.temporal = null
      state.episode = null
    }
  }

  // Forma da spedire al backend /chat (filtra automaticamente assi scaduti)
  const toChatReferent = computed(() => ({
    spatial: fresh.value.spatial ? {
      ...(fresh.value.spatial.space_id ? { space_id: fresh.value.spatial.space_id } : {}),
      ...(fresh.value.spatial.campus_area ? { campus_area: fresh.value.spatial.campus_area } : {}),
    } : null,
    temporal: fresh.value.temporal
      ? { year_from: fresh.value.temporal.year_from, year_to: fresh.value.temporal.year_to }
      : null,
    episode: fresh.value.episode ? { episode_id: fresh.value.episode.episode_id } : null,
  }))

  return {
    state: readonly(state),
    fresh,
    toChatReferent,
    setSpatial,
    setCampus,
    setTemporal,
    setEpisode,
    clear,
  }
}
