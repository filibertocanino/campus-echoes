import type { Env } from '../_shared/env'

// GET /api/dbcheck - diagnostica D1, no auth richiesta.
export const onRequestGet = async ({ env }: { env: Env }) => {
  const ok = (body: Record<string, unknown>) =>
    new Response(JSON.stringify(body, null, 2), {
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
    })

  const report: Record<string, unknown> = {}
  report.campus_db_bound = !!env.CAMPUS_DB

  if (!env.CAMPUS_DB) {
    return ok({ ...report, verdict: 'D1 non bindato - il worker usa il mock JSON' })
  }

  const db = env.CAMPUS_DB

  // 1. Oggetti sqlite_master
  try {
    const { results } = await db.prepare(
      "SELECT name, type FROM sqlite_master WHERE type IN ('table','index','trigger') ORDER BY type, name"
    ).all()
    report.sqlite_objects = results
  } catch (e: unknown) {
    report.sqlite_master_error = (e as Error)?.message ?? String(e)
    return ok({ ...report, verdict: 'Errore lettura sqlite_master - D1 vuoto o non raggiungibile' })
  }

  const objects = (report.sqlite_objects as Array<{ name: string; type: string }>)
  const hasEpisodes = objects.some(r => r.name === 'episodes' && r.type === 'table')
  const hasFts      = objects.some(r => r.name === 'episodes_fts')
  const hasTriggers = ['episodes_ai', 'episodes_au', 'episodes_ad'].every(t =>
    objects.some(r => r.name === t && r.type === 'trigger')
  )

  report.table_episodes     = hasEpisodes
  report.table_episodes_fts = hasFts
  report.triggers_ok        = hasTriggers

  if (!hasEpisodes) {
    return ok({ ...report, verdict: 'Tabella episodes mancante - esegui 0001_corpus.sql' })
  }

  // 2. Conteggio totale
  try {
    const row = await db.prepare('SELECT COUNT(*) as n FROM episodes').first<{ n: number }>()
    report.episodes_count = row?.n ?? 0
  } catch (e: unknown) {
    report.episodes_count_error = (e as Error)?.message ?? String(e)
  }

  // 3. Ripartizione per space_id
  try {
    const { results } = await db.prepare(
      'SELECT space_id, COUNT(*) as n FROM episodes GROUP BY space_id ORDER BY n DESC'
    ).all<{ space_id: string; n: number }>()
    report.episodes_per_space = results
  } catch (e: unknown) {
    report.episodes_per_space_error = (e as Error)?.message ?? String(e)
  }

  // 4. Elenco completo episodi (id, year, space_id, title)
  try {
    const { results } = await db.prepare(
      'SELECT id, year, space_id, title FROM episodes ORDER BY year'
    ).all<{ id: string; year: number; space_id: string; title: string }>()
    report.episodes_list = results
  } catch (e: unknown) {
    report.episodes_list_error = (e as Error)?.message ?? String(e)
  }

  // 5. Test FTS5 con query reale
  if (hasFts) {
    try {
      const { results } = await db.prepare(
        `SELECT e.id, e.title, bm25(episodes_fts) as rank
         FROM episodes_fts
         JOIN episodes e ON e.rowid = episodes_fts.rowid
         WHERE episodes_fts MATCH ?
         ORDER BY rank LIMIT 5`
      ).bind('politecnico').all<{ id: string; title: string; rank: number }>()
      report.fts_test_query  = 'politecnico'
      report.fts_test_results = results
    } catch (e: unknown) {
      report.fts_test_error = (e as Error)?.message ?? String(e)
    }
  }

  // 6. Verdict
  const count = (report.episodes_count as number) ?? 0
  if (count === 0) {
    report.verdict = 'Schema OK ma tabella vuota - esegui 0002_seed.sql'
  } else if (hasFts && hasTriggers && !report.fts_test_error) {
    report.verdict = `OK - ${count} episodi, FTS5 + trigger funzionanti`
  } else if (hasFts && !hasTriggers) {
    report.verdict = `FTS5 presente ma trigger mancanti - esegui 0003_repair_fts.sql`
  } else {
    report.verdict = `Schema parziale - ${count} episodi ma FTS5 con problemi`
  }

  return ok(report)
}
