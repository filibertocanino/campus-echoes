import type {
  CampusMemoryEpisode, EpisodeSpace, Filters, RetrievalAdapter, ScoredEpisode, SpaceFeature,
} from './types'

const tokenize = (text: string): string[] =>
  text
    .toLowerCase()
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(t => t.length > 2)

const STOP_WORDS = new Set([
  'che', 'con', 'per', 'una', 'uno', 'gli', 'lui', 'lei', 'sul', 'del', 'dei', 'dal',
  'the', 'and', 'for', 'with', 'this', 'that',
])

const SPACE_COORDS: Record<string, { lat: number; lon: number }> = {
  leo_de_donato:       { lat: 45.4776, lon: 9.2275 },
  leo_trifoglio:       { lat: 45.4800, lon: 9.2282 },
  leo_cripta_trifoglio:{ lat: 45.4800, lon: 9.2282 },
  leo_patio:           { lat: 45.4795, lon: 9.2273 },
  leo_piazza:          { lat: 45.4778, lon: 9.2272 },
  leo_campus:          { lat: 45.4782, lon: 9.2273 },
  bov_atrio_b14:       { lat: 45.5023, lon: 9.1560 },
  bov_bl27:            { lat: 45.5023, lon: 9.1560 },
  bov_design:          { lat: 45.5042, lon: 9.1643 },
  bov_b2:              { lat: 45.5059, lon: 9.1668 },
}

// Versione Workers-compatible: riceve i dati direttamente invece di leggerli da fs.
export class MockJsonAdapter implements RetrievalAdapter {
  constructor(
    private readonly corpus: CampusMemoryEpisode[],
    private readonly spaces: SpaceFeature[],
  ) {}

  async retrieve(query: string, filters: Filters, limit: number): Promise<ScoredEpisode[]> {
    const queryTokens = tokenize(query).filter(t => !STOP_WORDS.has(t))

    const filtered = this.corpus.filter((ep) => {
      if (filters.space_id && ep.space_ref.space_id !== filters.space_id) return false
      if (filters.year_from !== undefined && ep.time.year < filters.year_from) return false
      if (filters.year_to !== undefined && ep.time.year > filters.year_to) return false
      if (filters.themes && filters.themes.length > 0) {
        if (!filters.themes.some(t => ep.themes.includes(t))) return false
      }
      return true
    })

    const scored = filtered.map<ScoredEpisode>((episode) => {
      const haystack = tokenize(
        `${episode.title} ${episode.summary_long} ${episode.narrative} ${episode.tags.join(' ')} ${episode.themes.join(' ')}`,
      )
      const haystackSet = new Set(haystack)
      const matched = queryTokens.filter(qt => haystackSet.has(qt)).length
      const bm25 = queryTokens.length > 0 ? matched / queryTokens.length : 0
      const recencyLift = Math.min(1, Math.max(0, (episode.time.year - 1990) / 40)) * 0.1
      const filtersMatchBonus = (filters.space_id || filters.themes?.length) ? 0.15 : 0
      const score = bm25 * 0.7 + recencyLift + filtersMatchBonus
      return {
        episode,
        score: Number(score.toFixed(4)),
        score_breakdown: { bm25: Number(bm25.toFixed(4)), dense: 0, filters_match: filtersMatchBonus > 0 },
      }
    })

    const sorted = queryTokens.length === 0
      ? scored.sort((a, b) => b.episode.time.year - a.episode.time.year)
      : scored.sort((a, b) => b.score - a.score)

    return sorted.slice(0, limit)
  }

  async getEpisodeById(id: string): Promise<CampusMemoryEpisode | null> {
    return this.corpus.find(ep => ep.id === id) ?? null
  }

  async listSpaces(): Promise<SpaceFeature[]> {
    return this.spaces
  }

  async listEpisodeTitles(): Promise<{ id: string; title: string }[]> {
    return this.corpus.map(ep => ({ id: ep.id, title: ep.title }))
  }

  async listEpisodeSpaces(): Promise<EpisodeSpace[]> {
    const seen = new Set<string>()
    const out: EpisodeSpace[] = []
    for (const ep of this.corpus) {
      if (!seen.has(ep.space_ref.space_id)) {
        seen.add(ep.space_ref.space_id)
        const coords = SPACE_COORDS[ep.space_ref.space_id]
        out.push({
          space_id: ep.space_ref.space_id,
          human_label: ep.space_ref.human_label ?? ep.space_ref.space_id,
          campus_area: ep.space_ref.campus_area ?? '',
          lat: coords?.lat ?? null,
          lon: coords?.lon ?? null,
        })
      }
    }
    return out.sort((a, b) => a.campus_area.localeCompare(b.campus_area) || a.human_label.localeCompare(b.human_label))
  }
}
