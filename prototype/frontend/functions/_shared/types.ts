export type Theme =
  | 'music' | 'politics' | 'protest' | 'celebration' | 'talk' | 'exhibition'
  | 'sport' | 'graduation' | 'festival' | 'press' | 'inauguration'
  | 'memorial' | 'controversy' | 'ritual'

export interface CampusMemoryEpisode {
  id: string
  title: string
  title_en?: string
  summary_short: string
  summary_long: string
  narrative: string
  narrative_en?: string
  memory_type: 'social_memory' | 'episodic_memory' | 'institutional_memory' | 'architectural_memory'
  time: {
    year: number
    month?: number | null
    day?: number | null
    iso_date?: string | null
    decade: string
    is_estimated: boolean
  }
  space_ref: {
    space_id: string
    building?: string | null
    campus_area?: string | null
    human_label?: string | null
    coordinates?: { lat: number; lng: number } | null
    spatial_confidence: number
  }
  themes: Theme[]
  tags: string[]
  source: {
    origin: 'wayback' | 'live' | 'manual' | 'user_contribution'
    source_url: string
    archive_snapshot?: string | null
    wayback_url?: string | null
    image_url?: string | null
    fetched_at: string
    extraction_confidence: number
  }
  language: 'it' | 'en' | 'mixed'
  [key: string]: unknown
}

export interface Filters {
  space_id?: string
  campus_area?: string   // prefix match: tutti i row con campus_area = valore
  year_from?: number
  year_to?: number
}

export interface ScoredEpisode {
  episode: CampusMemoryEpisode
  score: number
  score_breakdown: {
    bm25: number
    dense: number
    filters_match: boolean
  }
}

export interface SpaceFeature {
  type: 'Feature'
  geometry: { type: 'Point' | 'Polygon'; coordinates: number[] | number[][][] }
  properties: {
    id: string
    human_label: string
    building: string | null
    campus_area: string
    space_type: string
    qr_marker_id: string | null
    nft_artifacts: Array<{ nft_id: string; artifact_label: string; artifact_type: string }>
    memory_count: number
    indoor: boolean
  }
}

export interface EpisodeSpace {
  space_id: string
  human_label: string
  campus_area: string
  lat?: number | null
  lon?: number | null
}

export interface RetrievalAdapter {
  retrieve(query: string, filters: Filters, limit: number): Promise<ScoredEpisode[]>
  getEpisodeById(id: string): Promise<CampusMemoryEpisode | null>
  listSpaces(): Promise<SpaceFeature[]>
  listEpisodeSpaces(): Promise<EpisodeSpace[]>
  listEpisodeTitles(): Promise<{ id: string; title: string }[]>
}
