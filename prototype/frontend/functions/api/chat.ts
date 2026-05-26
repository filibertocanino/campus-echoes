import OpenAI from 'openai'
import type { Env } from '../_shared/env'
import type { Filters } from '../_shared/types'
import { getAdapter } from '../_shared/adapter'
import { makeTtsText } from '../_shared/tts-utils'

type QueryType = 'welcome' | 'qr_scan' | 'nft_scan' | 'space_select' | 'user'

interface ChatBody {
  user_query: string
  query_type?: QueryType
  referent?: {
    spatial?: { space_id?: string; campus_area?: string }
    temporal?: { year_from?: number; year_to?: number }
    episode?: { episode_id?: string } | null
  }
  history?: Array<{ role: 'user' | 'assistant'; content: string }>
}

export const onRequestPost = async ({ request, env }: { request: Request; env: Env }) => {
  const start = Date.now()
  const body = await request.json() as ChatBody
  const userQuery = body.user_query?.trim() ?? ''
  const queryType: QueryType = body.query_type ?? 'user'

  const filters: Filters = {
    space_id: body.referent?.spatial?.space_id,
    campus_area: body.referent?.spatial?.campus_area,
    year_from: body.referent?.temporal?.year_from,
    year_to: body.referent?.temporal?.year_to,
  }

  // Welcome: risposta fissa + suggestions casuali da pool curati (no retrieval, no LLM).
  if (queryType === 'welcome') {
    const LUOGHI = [
      'Cosa è successo nell\'Aula De Donato?',
      'Cosa c\'è stato in Piazza Leonardo?',
      'Raccontami di qualcosa al Campus Bovisa',
      'Dimmi qualcosa del Trifoglio',
      'Cosa è successo al Campus Leonardo?',
    ]
    const EVENTI = [
      'Ci sono stati concerti?',
      'C\'è stato qualche evento sulla sostenibilità?',
      'Dimmi di qualche festival o rassegna',
      'C\'è stata qualche conferenza su tecnologia o scienza?',
      'C\'è stato qualche evento internazionale?',
    ]
    const PERIODI = [
      'Cosa è successo negli anni 2010?',
      'Dimmi di qualcosa del 2009',
      'Cosa c\'è stato dopo il 2020?',
      'Raccontami di qualcosa prima del 2015',
    ]
    const pick = <T>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)]
    const answer = 'Benvenuto! Quale spazio o evento del Politecnico di Milano vuoi esplorare oggi?'
    return Response.json({
      answer,
      citations: [],
      tts_text: answer,
      suggestions: [pick(LUOGHI), pick(EVENTI), pick(PERIODI)],
      took_ms: Date.now() - start,
    })
  }

  // NFT scan: risposta immediata senza retrieval/LLM con saluto spaziale e suggestions fisse.
  if (queryType === 'nft_scan') {
    const spaceLabel = filters.space_id === 'leo_de_donato'
      ? 'Aula De Donato'
      : filters.campus_area === 'Bovisa'
      ? 'Campus Bovisa'
      : 'Campus Leonardo'
    const answer = `Benvenuto in ${spaceLabel}! Che eventi vuoi esplorare oggi?`
    return Response.json({
      answer,
      citations: [],
      tts_text: answer,
      suggestions: [
        'Cosa è successo qui di recente?',
        'Ci sono eventi in questo spazio prima del 2016?',
        'Raccontami il tuo evento preferito',
      ],
      took_ms: Date.now() - start,
    })
  }

  const adapter = getAdapter(env)
  let topK
  try {
    if (body.referent?.episode?.episode_id && (queryType === 'qr_scan' || queryType === 'nft_scan')) {
      // For scan triggers: retrieve the specific episode directly, bypassing FTS.
      // For user follow-ups: run normal FTS so the conversation can navigate beyond the scanned episode.
      const ep = await adapter.getEpisodeById(body.referent.episode.episode_id)
      topK = ep
        ? [{ episode: ep, score: 1, score_breakdown: { bm25: 1, dense: 0, filters_match: true } }]
        : []
    } else {
      topK = await adapter.retrieve(userQuery, filters, 3)
    }
  } catch (err: unknown) {
    const e = err as { message?: string }
    console.error('[chat] retrieval error', e.message)
    return Response.json({ error: 'retrieval_failed', hint: e.message ?? 'DB error' }, { status: 503 })
  }

  // Per query utente: filtra per score. Per welcome/nft_scan/qr_scan: nessun filtro.
  if (queryType === 'user') {
    topK = topK.filter(r => r.score >= 0.20)
  }

  // Se zero risultati utili: prima ritenta con query vuota ma stessi filtri (es. "Altro?" con
  // chip 2009 attivo deve recuperare altri episodi del 2009, non i piu' recenti senza filtro).
  if (topK.length === 0) {
    try { topK = await adapter.retrieve('', filters, 3) } catch {}
  }
  const hasActiveFilter = !!(filters.space_id || filters.campus_area)
  let usedNoFilterFallback = false
  if (topK.length === 0) {
    usedNoFilterFallback = true
    try { topK = await adapter.retrieve('', {}, 3) } catch {}
  }

  // Inietta gli episodi citati nell'ultimo turno assistant (follow-up conversazionale).
  // Senza questo, query ambigue come "si, a chi era rivolto?" non trovano il contesto giusto
  // perche' FTS5 usa solo la query corrente e puo' recuperare episodi irrilevanti.
  const lastAssistantContent = [...(body.history ?? [])].reverse().find(m => m.role === 'assistant')?.content ?? ''
  const prevCitedIds = [...lastAssistantContent.matchAll(/\[([^\]]+)\]/g)].map(m => m[1]).slice(0, 2)
  for (const cId of prevCitedIds) {
    if (!topK.some(r => r.episode.id === cId)) {
      try {
        const ep = await adapter.getEpisodeById(cId)
        if (ep) topK.unshift({ episode: ep, score: 0.85, score_breakdown: { bm25: 0.85, dense: 0, filters_match: false } })
      } catch {}
    }
  }
  // Ri-ordina per score e rispetta il limite 3
  topK.sort((a, b) => b.score - a.score)
  topK = topK.slice(0, 3)

  const hasContext = topK.length > 0
  const isRedirect = queryType === 'user' && !hasContext

  const provider = env.LLM_PROVIDER ?? 'azure-foundry'
  const baseUrl = (provider === 'azure-openai' ? env.AZURE_OPENAI_ENDPOINT : env.AZURE_FOUNDRY_ENDPOINT) ?? ''
  const apiKey = (provider === 'azure-openai' ? env.AZURE_OPENAI_API_KEY : env.AZURE_FOUNDRY_API_KEY) ?? ''
  const model = provider === 'azure-openai'
    ? (env.AZURE_OPENAI_DEPLOYMENT ?? 'gpt-4o-mini')
    : (env.AZURE_FOUNDRY_MODEL ?? 'grok-4-20-reasoning')

  if (!baseUrl || !apiKey) {
    return Response.json({ error: 'llm_config_missing', hint: `Provider: ${provider}` }, { status: 503 })
  }

  const constructedBaseUrl = baseUrl.replace(/\/$/, '') + '/'
  console.log('[chat] llm init', { provider, model, baseUrl: constructedBaseUrl })
  const aiClient = new OpenAI({ baseURL: constructedBaseUrl, apiKey })

  const contextBlock = topK.map((r, i) => {
    const e = r.episode
    return `Episodio ${i + 1} (id=${e.id}, anno=${e.time.year}, spazio=${e.space_ref.human_label ?? e.space_ref.space_id}):\n${e.title}\n${e.narrative}`
  }).join('\n\n')

  const specialInstruction = queryType === 'welcome'
    ? '\nISTRUZIONE - BENVENUTO: Una sola frase colloquiale e breve per aprire. La domanda e\' opzionale e va nella stessa frase, non separata.'
    : queryType === 'qr_scan'
    ? '\nISTRUZIONE - QR SCAN: Una sola frase: presenta il titolo e l\'anno dell\'evento (NON lo spazio fisico), includi [id]. Le suggestions devono aiutare a esplorare quell\'evento o trovare eventi correlati.'
    : queryType === 'nft_scan'
    ? '\nISTRUZIONE - NFT SCAN: Una sola frase di benvenuto spaziale: cita solo il nome dello spazio fisico riconosciuto, NON titoli di eventi o episodi specifici anche se presenti nel contesto. Invita a fare domande in modo naturale.'
    : queryType === 'space_select'
    ? '\nISTRUZIONE - SPAZIO SELEZIONATO: Una sola frase: presenta lo spazio con curiosita\'. Nessun elenco di opzioni.'
    : isRedirect
    ? '\nISTRUZIONE - FUORI TEMA: La domanda non riguarda il Politecnico di Milano. Rispondi con una frase gentile di reindirizzo e proponi un aspetto della memoria del Politecnico che puoi esplorare.'
    : ''

  const systemPrompt = `Sei Campus Echoes, l'assistente che racconta la memoria storica degli spazi del Politecnico di Milano. Rispondi sempre in italiano.

REGOLE OBBLIGATORIE:
• MAX 2 FRASI per risposta. Eccezione: se l'utente chiede esplicitamente "dimmi di più", "raccontami tutto", "approfondisci" o "in dettaglio", usa la narrativa completa dell'episodio senza limite di frasi.
• Cita gli episodi con [cm_id-completo] subito dopo l'affermazione. Non inventare fatti non supportati dal contesto.
• Se la domanda è fuori tema (non riguarda il Politecnico di Milano), rispondi con 1 frase gentile di reindirizzo + una domanda su un tema che puoi esplorare.
• Per risposte a query utente: termina con UNA domanda breve che invita a continuare (tranne narrativa completa). Per benvenuto e scan: la domanda e' opzionale e integrata nella risposta, non una riga separata.${specialInstruction}

FORMATO RISPOSTA OBBLIGATORIO: rispondi SOLO con un oggetto JSON valido, nessun testo fuori dal JSON.
{"answer":"<risposta con [id_episodio] inline>","suggestions":["<domanda 1>","<domanda 2>"]}
Regole suggestions: 2-3 domande brevi in italiano (max 8 parole ciascuna). Le domande devono essere coerenti con l'episodio o il tema che hai appena menzionato nella risposta: non fare riferimento a episodi presenti nel contesto ma non citati. NON includere nomi di eventi, spazi o campus: usa solo pronomi e riferimenti impliciti (es. "Chi ha parlato?" non "Chi ha parlato alla conferenza X?"). Almeno una approfondisce il contenuto appena descritto; almeno una apre verso un altro periodo o tema dello stesso spazio.`

  const userMsg = `${userQuery ? `Domanda: "${userQuery}"` : '(avvia conversazione)'}

Contesto (${topK.length} episodi):
${contextBlock || '(nessun episodio nel contesto)'}

Rispondi seguendo le regole del system prompt.`

  // Reasoning models (grok-4-20-reasoning) possono impiegare 60-120s.
  // CF Pages Functions ha un wall-clock timeout di 30s: usiamo Promise.race a 24s
  // perche' AbortController con openai v6 SDK non e' affidabile in CF Workers.
  const llmPromise = aiClient.chat.completions.create({
    model,
    messages: [
      { role: 'system', content: systemPrompt },
      ...(body.history ?? []),
      { role: 'user', content: userMsg },
    ],
    temperature: 0.85,
    ...(provider === 'azure-openai' ? { presence_penalty: 0.6, frequency_penalty: 0.4, response_format: { type: 'json_object' } } : {}),
  })

  const timeoutPromise = new Promise<never>((_, reject) =>
    setTimeout(
      () => reject(Object.assign(new Error(`Il modello ${model} non ha risposto entro 24s. Riprova.`), { name: 'LlmTimeout' })),
      24_000,
    )
  )

  let answer = ''
  let llmSuggestions: string[] = []
  try {
    const completion = await Promise.race([llmPromise, timeoutPromise])
    const raw = completion.choices[0]?.message?.content?.trim() ?? ''
    try {
      const parsed = JSON.parse(raw)
      answer = (parsed.answer ?? '').trim()
      llmSuggestions = Array.isArray(parsed.suggestions) ? parsed.suggestions.slice(0, 3) : []
    } catch {
      // Modello non ha rispettato il formato JSON - usa il testo grezzo come answer
      answer = raw
    }
  } catch (err: unknown) {
    const e = err as { status?: number; code?: string; message?: string; name?: string }
    if (e.name === 'LlmTimeout') {
      console.error('[chat] llm timeout after 24s', { model, provider })
      return Response.json(
        { error: 'llm_timeout', hint: e.message ?? `Il modello ${model} non ha risposto entro 24s. Riprova.` },
        { status: 503 }
      )
    }
    console.error('[chat] llm error', { status: e.status, code: e.code, message: e.message })
    return Response.json(
      { error: 'llm_failed', llm_status: e.status ?? null, hint: e.message ?? 'Errore LLM' },
      { status: 502 }
    )
  }

  const citations = topK
    .filter(r => answer.includes(r.episode.id))
    .map(r => ({
      episode_id: r.episode.id,
      title: r.episode.title,
      wayback_url: r.episode.source.wayback_url,
      image_url: r.episode.source.image_url ?? null,
      snippet: r.episode.summary_short,
    }))

  return Response.json({ answer, citations, tts_text: makeTtsText(answer), suggestions: llmSuggestions, used_no_filter_fallback: usedNoFilterFallback, took_ms: Date.now() - start })
}
