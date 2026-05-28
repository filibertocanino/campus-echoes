import type { CampusMemoryEpisode, EpisodeSpace, Filters, RetrievalAdapter, ScoredEpisode, SpaceFeature } from './types'
import spacesData from './spaces.mock.json'

interface D1Database {
  prepare(query: string): D1PreparedStatement
}
interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement
  all<T = Record<string, unknown>>(): Promise<{ results: T[] }>
  first<T = Record<string, unknown>>(): Promise<T | null>
}

type EpisodeRow = {
  id: string; title: string; title_en: string | null; summary_short: string; summary_long: string
  narrative: string; narrative_en: string | null; memory_type: string; year: number; month: number | null
  decade: string; space_id: string; campus_area: string | null; human_label: string | null
  spatial_confidence: number; themes: string; tags: string
  wayback_url: string | null; image_url: string | null
  extraction_confidence: number; language: string
  fts_rank?: number
}

function rowToEpisode(row: EpisodeRow): CampusMemoryEpisode {
  return {
    id: row.id,
    title: row.title,
    title_en: row.title_en ?? undefined,
    summary_short: row.summary_short ?? '',
    summary_long: row.summary_long ?? '',
    narrative: row.narrative ?? '',
    narrative_en: row.narrative_en ?? undefined,
    memory_type: row.memory_type as CampusMemoryEpisode['memory_type'],
    time: {
      year: row.year,
      month: row.month ?? null,
      day: null,
      iso_date: null,
      decade: row.decade,
      is_estimated: false,
    },
    space_ref: {
      space_id: row.space_id,
      building: null,
      campus_area: row.campus_area ?? null,
      human_label: row.human_label ?? null,
      coordinates: null,
      spatial_confidence: row.spatial_confidence,
    },
    themes: JSON.parse(row.themes ?? '[]'),
    tags: JSON.parse(row.tags ?? '[]'),
    source: {
      origin: 'manual',
      source_url: row.wayback_url ?? '',
      archive_snapshot: null,
      wayback_url: row.wayback_url ?? null,
      image_url: row.image_url ?? null,
      fetched_at: new Date().toISOString(),
      extraction_confidence: row.extraction_confidence,
    },
    language: (row.language ?? 'it') as CampusMemoryEpisode['language'],
  }
}

const ITALIAN_STOP_WORDS = new Set([
  'cosa', 'che', 'era', 'e', 'il', 'la', 'lo', 'gli', 'le', 'un', 'una', 'uno',
  'di', 'da', 'in', 'con', 'su', 'per', 'tra', 'fra', 'a', 'agli', 'alle', 'nei',
  'nelle', 'quello', 'quella', 'questo', 'questa', 'sono', 'stato', 'stata',
  'ho', 'ha', 'hanno', 'mi', 'ti', 'si', 'ci', 'vi', 'me', 'te', 'se',
  'non', 'ma', 'o', 'ne', 'al', 'del', 'dal', 'nel', 'sul', 'col', 'dei',
  'come', 'quando', 'dove', 'perche', 'qual', 'qui', 'qua', 'li',
  'anni', 'anno', 'fa', 'poi', 'anche', 'piu', 'molto', 'tanto',
  'succedeva', 'successo', 'succede', 'dimmi', 'raccontami', 'parlami',
])

// Converte una query in linguaggio naturale in una query FTS5 OR
// per evitare che AND implicito elimini risultati con parole parzialmente presenti.
function toFts5OrQuery(query: string): string {
  const tokens = query
    .toLowerCase()
    .replace(/[^\w\sàèéìòù]/g, ' ')
    .split(/\s+/)
    .filter(t => t.length >= 3 && !ITALIAN_STOP_WORDS.has(t))
  if (tokens.length === 0) {
    const first = query.trim().split(/\s+/)[0] ?? query.trim()
    return `"${first.replace(/"/g, '')}"`
  }
  return tokens.map(t => `"${t.replace(/"/g, '')}"`).join(' OR ')
}

export class D1Adapter implements RetrievalAdapter {
  private readonly spaces: SpaceFeature[]

  constructor(private readonly db: D1Database) {
    this.spaces = (spacesData as unknown as { features: SpaceFeature[] }).features
  }

  async retrieve(query: string, filters: Filters, limit: number): Promise<ScoredEpisode[]> {
    const hasQuery = query.trim().length > 0
    let rows: EpisodeRow[]

    if (hasQuery) {
      // FTS5 BM25 search - rank è negativo (più basso = più rilevante)
      // Fallback a LIKE se FTS5 non disponibile (tabella non ancora creata)
      const spatialActive = !!(filters.space_id || filters.campus_area)
      const ftsLimit = spatialActive ? 999 : limit * 4
      try {
        const ftsQuery = toFts5OrQuery(query)
        const result = await this.db.prepare(`
          SELECT e.*, episodes_fts.rank AS fts_rank
          FROM episodes_fts
          JOIN episodes e ON e.rowid = episodes_fts.rowid
          WHERE episodes_fts MATCH ?
          ORDER BY episodes_fts.rank
          LIMIT ?
        `).bind(ftsQuery, ftsLimit).all<EpisodeRow>()
        rows = result.results
      } catch {
        const kw = query.trim().split(/\s+/).find(t => t.length >= 4) ?? query.trim().split(/\s+/)[0] ?? query
        const like = `%${kw.slice(0, 30)}%`
        const result = await this.db.prepare(`
          SELECT * FROM episodes
          WHERE title LIKE ? OR narrative LIKE ? OR tags LIKE ?
          ORDER BY year DESC LIMIT ?
        `).bind(like, like, like, ftsLimit).all<EpisodeRow>()
        rows = result.results
      }
    } else {
      // Fetch a high enough ceiling so JS space/campus filters can match minority episodes.
      // With 14 episodes, limit*4=12 would exclude the 2 oldest (2009), making leo_trifoglio
      // (single 2009 episode) invisible - fallback then returns wrong-campus results.
      const fetchLimit = (filters.space_id || filters.campus_area) ? 999 : limit * 4
      const result = await this.db.prepare(`
        SELECT * FROM episodes ORDER BY year DESC LIMIT ?
      `).bind(fetchLimit).all<EpisodeRow>()
      rows = result.results
    }

    // Filtri in JS (FTS5 su D1 non supporta WHERE misto facilmente)
    const filtered = rows.filter((row) => {
      if (filters.space_id && row.space_id !== filters.space_id) return false
      if (filters.campus_area && row.campus_area !== filters.campus_area) return false
      if (filters.year_from !== undefined && row.year < filters.year_from) return false
      if (filters.year_to !== undefined && row.year > filters.year_to) return false
      if (filters.themes?.length) {
        const epThemes: string[] = JSON.parse(row.themes ?? '[]')
        if (!filters.themes.some(t => epThemes.includes(t))) return false
      }
      return true
    })

    return filtered.slice(0, limit).map((row) => {
      // FTS5 rank è negativo; normalizziamo a 0-1. Floor a 0.3 per garantire che ogni
      // risultato FTS5 superi la soglia 0.20 in chat.ts.
      const bm25 = hasQuery ? Math.max(0.3, 1 / (1 + Math.abs(row.fts_rank ?? 1) * 0.1)) : 0.5
      const filtersMatchBonus = (filters.space_id || filters.campus_area || filters.themes?.length) ? 0.15 : 0
      const score = Number((bm25 + filtersMatchBonus).toFixed(4))
      return {
        episode: rowToEpisode(row),
        score,
        score_breakdown: { bm25, dense: 0, filters_match: filtersMatchBonus > 0 },
      }
    })
  }

  async getEpisodeById(id: string): Promise<CampusMemoryEpisode | null> {
    const row = await this.db.prepare('SELECT * FROM episodes WHERE id = ?').bind(id).first<EpisodeRow>()
    return row ? rowToEpisode(row) : null
  }

  async listSpaces(): Promise<SpaceFeature[]> {
    return this.spaces
  }

  async listEpisodeTitles(): Promise<{ id: string; title: string }[]> {
    const result = await this.db.prepare('SELECT id, title FROM episodes ORDER BY id').all<{ id: string; title: string }>()
    return result.results
  }

  async listEpisodeSpaces(): Promise<EpisodeSpace[]> {
    const result = await this.db.prepare(`
      SELECT DISTINCT e.space_id,
        COALESCE(s.human_label, e.human_label) AS human_label,
        COALESCE(s.campus_area, e.campus_area) AS campus_area,
        s.lat, s.lon
      FROM episodes e
      LEFT JOIN spaces s ON s.space_id = e.space_id
      ORDER BY COALESCE(s.campus_area, e.campus_area), COALESCE(s.human_label, e.human_label)
    `).all<{ space_id: string; human_label: string; campus_area: string; lat: number | null; lon: number | null }>()
    return result.results
  }
}
