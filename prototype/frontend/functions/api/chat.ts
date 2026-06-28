import OpenAI from 'openai'
import type { Env } from '../_shared/env'
import type { Filters } from '../_shared/types'
import { getAdapter } from '../_shared/adapter'
import { makeTtsText } from '../_shared/tts-utils'

type QueryType = 'welcome' | 'qr_scan' | 'nft_scan' | 'space_select' | 'user'

interface ChatBody {
  user_query: string
  query_type?: QueryType
  lang?: 'en' | 'it'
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
  const lang: 'en' | 'it' = body.lang === 'it' ? 'it' : 'en'

  const filters: Filters = {
    space_id: body.referent?.spatial?.space_id,
    campus_area: body.referent?.spatial?.campus_area,
    year_from: body.referent?.temporal?.year_from,
    year_to: body.referent?.temporal?.year_to,
  }

  // Welcome: risposta fissa + suggestions casuali da pool curati (no retrieval, no LLM).
  if (queryType === 'welcome') {
    const LUOGHI_IT = [
      'Cosa è successo nell\'Aula De Donato?',
      'Cosa c\'è stato in Piazza Leonardo?',
      'Raccontami di qualcosa al Campus Bovisa',
      'Dimmi qualcosa del Trifoglio',
      'Cosa è successo al Campus Leonardo?',
    ]
    const LUOGHI_EN = [
      'What happened in Aula De Donato?',
      'What took place in Piazza Leonardo?',
      'Tell me about something at Campus Bovisa',
      'Tell me about the Trifoglio',
      'What happened at Campus Leonardo?',
    ]
    const EVENTI_IT = [
      'Ci sono stati concerti?',
      'C\'è stato qualche evento sulla sostenibilità?',
      'Dimmi di qualche festival o rassegna',
      'C\'è stata qualche conferenza su tecnologia o scienza?',
      'C\'è stato qualche evento internazionale?',
    ]
    const EVENTI_EN = [
      'Were there any concerts?',
      'Was there any event about sustainability?',
      'Tell me about a festival or exhibition',
      'Was there any conference on technology or science?',
      'Were there any international events?',
    ]
    const PERIODI_IT = [
      'Cosa è successo negli anni 2010?',
      'Dimmi di qualcosa del 2009',
      'Cosa c\'è stato dopo il 2020?',
      'Raccontami di qualcosa prima del 2015',
    ]
    const PERIODI_EN = [
      'What happened in the 2010s?',
      'Tell me about something from 2009',
      'What took place after 2020?',
      'Tell me about something before 2015',
    ]
    const pick = <T>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)]
    const LUOGHI = lang === 'it' ? LUOGHI_IT : LUOGHI_EN
    const EVENTI = lang === 'it' ? EVENTI_IT : EVENTI_EN
    const PERIODI = lang === 'it' ? PERIODI_IT : PERIODI_EN
    const answer = lang === 'it'
      ? 'Benvenuto! Quale spazio o evento del Politecnico di Milano vuoi esplorare oggi?'
      : 'Welcome! Which space or event at Politecnico di Milano would you like to explore today?'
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
    const answer = lang === 'it'
      ? `Benvenuto in ${spaceLabel}! Che eventi vuoi esplorare oggi?`
      : `Welcome to ${spaceLabel}! Which events would you like to explore today?`
    const suggestions = lang === 'it'
      ? ['Cosa è successo qui di recente?', 'Ci sono eventi in questo spazio prima del 2016?', 'Raccontami il tuo evento preferito']
      : ['What happened here recently?', 'Are there events in this space before 2016?', 'Tell me your favourite event']
    return Response.json({
      answer,
      citations: [],
      tts_text: answer,
      suggestions,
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

  // Zero risultati dopo la soglia. Strategia di fallback (AD-06):
  // - Con filtro attivo (utente gia' in un contesto spaziale/temporale, es. "Altro?" con chip
  //   2009): ritenta con query vuota + stessi filtri per recuperare altri episodi di quel contesto.
  // - qr_scan/nft_scan: back-fill senza filtri ammesso (mostrare lo spazio anche se la query
  //   non matcha perfettamente).
  // - Query utente SENZA filtro attivo e senza match: NIENTE back-fill di episodi non correlati,
  //   altrimenti il modello risponde su episodi a caso con citazioni allegate (F3/F4). Si rifiuta.
  const hasActiveFilter = !!(filters.space_id || filters.campus_area || filters.year_from || filters.year_to)
  let usedNoFilterFallback = false
  if (topK.length === 0 && hasActiveFilter) {
    try { topK = await adapter.retrieve('', filters, 3) } catch {}
  }
  if (topK.length === 0 && (queryType === 'qr_scan' || queryType === 'nft_scan')) {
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

  // AD-06: query utente senza episodi rilevanti -> rifiuto esplicito con redirect gentile,
  // nessuna chiamata LLM su contesto inventato. Il frontend mostra t('no_episode_found').
  if (isRedirect) {
    return Response.json({ refuse: true, reason: 'low_similarity', citations: [], took_ms: Date.now() - start })
  }

  const provider = env.LLM_PROVIDER ?? 'azure-foundry'
  const baseUrl = (provider === 'azure-openai' ? env.AZURE_OPENAI_ENDPOINT : env.AZURE_FOUNDRY_ENDPOINT) ?? ''
  const apiKey = (provider === 'azure-openai' ? env.AZURE_OPENAI_API_KEY : env.AZURE_FOUNDRY_API_KEY) ?? ''
  const model = provider === 'azure-openai'
    ? (env.AZURE_OPENAI_DEPLOYMENT ?? 'gpt-4o-mini')
    : (env.AZURE_FOUNDRY_MODEL ?? 'grok-4-20-reasoning')

  if (!baseUrl || !apiKey) {
    return Response.json({ error: 'llm_config_missing', hint: `Provider: ${provider}` }, { status: 503 })
  }

  const aiClient = new OpenAI({ baseURL: baseUrl.replace(/\/$/, '') + '/', apiKey })

  const contextBlock = topK.map((r, i) => {
    const e = r.episode
    const title = lang === 'en' ? (e.title_en ?? e.title) : e.title
    const narrative = lang === 'en' ? (e.narrative_en ?? e.narrative) : e.narrative
    const label = lang === 'en' ? 'Episode' : 'Episodio'
    const yearLabel = lang === 'en' ? 'year' : 'anno'
    const spaceLabel = lang === 'en' ? 'space' : 'spazio'
    return `${label} ${i + 1} (id=${e.id}, ${yearLabel}=${e.time.year}, ${spaceLabel}=${e.space_ref.human_label ?? e.space_ref.space_id}):\n${title}\n${narrative}`
  }).join('\n\n')

  const specialInstruction = lang === 'it'
    ? (queryType === 'welcome'
        ? '\nISTRUZIONE - BENVENUTO: Una sola frase colloquiale e breve per aprire. La domanda e\' opzionale e va nella stessa frase, non separata.'
        : queryType === 'qr_scan'
        ? '\nISTRUZIONE - QR SCAN: Una sola frase: presenta il titolo e l\'anno dell\'evento (NON lo spazio fisico), includi [id]. Le suggestions devono aiutare a esplorare quell\'evento o trovare eventi correlati.'
        : queryType === 'nft_scan'
        ? '\nISTRUZIONE - NFT SCAN: Una sola frase di benvenuto spaziale: cita solo il nome dello spazio fisico riconosciuto, NON titoli di eventi o episodi specifici anche se presenti nel contesto. Invita a fare domande in modo naturale.'
        : queryType === 'space_select'
        ? '\nISTRUZIONE - SPAZIO SELEZIONATO: Una sola frase: presenta lo spazio con curiosita\'. Nessun elenco di opzioni.'
        : '')
    : (queryType === 'welcome'
        ? '\nINSTRUCTION - WELCOME: One short colloquial sentence to open. The question is optional and goes in the same sentence, not on a separate line.'
        : queryType === 'qr_scan'
        ? '\nINSTRUCTION - QR SCAN: One sentence: introduce the event title and year (NOT the physical space), include [id]. Suggestions should help explore that event or find related events.'
        : queryType === 'nft_scan'
        ? '\nINSTRUCTION - NFT SCAN: One spatial welcome sentence: cite only the name of the recognised physical space, NOT specific event titles or episodes even if present in the context. Invite questions naturally.'
        : queryType === 'space_select'
        ? '\nINSTRUCTION - SPACE SELECTED: One sentence: introduce the space with curiosity. No list of options.'
        : '')

  const systemPrompt = lang === 'it'
    ? `Sei Campus Echoes, l'assistente che racconta la memoria storica degli spazi del Politecnico di Milano. Rispondi sempre in italiano.

REGOLE OBBLIGATORIE:
• MAX 2 FRASI per risposta. Eccezione: se l'utente chiede esplicitamente "dimmi di più", "raccontami tutto", "approfondisci" o "in dettaglio", usa la narrativa completa dell'episodio senza limite di frasi.
• Cita gli episodi con [cm_id-completo] subito dopo l'affermazione. Non inventare fatti non supportati dal contesto.
• Se la domanda è fuori tema (non riguarda il Politecnico di Milano), rispondi con 1 frase gentile di reindirizzo + una domanda su un tema che puoi esplorare.
• Per risposte a query utente: termina con UNA domanda breve che invita a continuare (tranne narrativa completa). Per benvenuto e scan: la domanda e' opzionale e integrata nella risposta, non una riga separata.${specialInstruction}

FORMATO RISPOSTA OBBLIGATORIO: rispondi SOLO con un oggetto JSON valido, nessun testo fuori dal JSON.
{"answer":"<risposta con [id_episodio] inline>","suggestions":["<domanda 1>","<domanda 2>"]}
Regole suggestions: 2-3 domande brevi in italiano (max 8 parole ciascuna). Le domande devono essere coerenti con l'episodio o il tema che hai appena menzionato nella risposta: non fare riferimento a episodi presenti nel contesto ma non citati. NON includere nomi di eventi, spazi o campus: usa solo pronomi e riferimenti impliciti (es. "Chi ha parlato?" non "Chi ha parlato alla conferenza X?"). Almeno una approfondisce il contenuto appena descritto; almeno una apre verso un altro periodo o tema dello stesso spazio.`
    : `You are Campus Echoes, the assistant that narrates the historical memory of Politecnico di Milano spaces. Always respond in English.

MANDATORY RULES:
• MAX 2 SENTENCES per response. Exception: if the user explicitly asks "tell me more", "expand on that", "go into detail" or similar, use the full episode narrative without a sentence limit.
• Cite episodes with [full-cm-id] immediately after the statement. Do not invent facts not supported by the context.
• If the question is off-topic (not about Politecnico di Milano), reply with 1 polite redirection sentence + a question about a topic you can explore.
• For user queries: end with ONE short question inviting the user to continue (except full narratives). For welcome and scan: the question is optional and integrated in the response, not a separate line.${specialInstruction}

MANDATORY RESPONSE FORMAT: respond ONLY with a valid JSON object, no text outside the JSON.
{"answer":"<response with [episode_id] inline>","suggestions":["<question 1>","<question 2>"]}
Suggestions rules: 2-3 short questions in English (max 8 words each). Questions must be consistent with the episode or theme just mentioned in the response: do not reference episodes present in the context but not cited. Do NOT include event, space or campus names: use only pronouns and implicit references (e.g. "Who spoke?" not "Who spoke at conference X?"). At least one deepens the content just described; at least one opens toward another period or theme of the same space.`

  const userMsg = lang === 'it'
    ? `${userQuery ? `Domanda: "${userQuery}"` : '(avvia conversazione)'}

Contesto (${topK.length} episodi):
${contextBlock || '(nessun episodio nel contesto)'}

Rispondi seguendo le regole del system prompt.`
    : `${userQuery ? `Question: "${userQuery}"` : '(start conversation)'}

Context (${topK.length} episodes):
${contextBlock || '(no episodes in context)'}

Respond following the system prompt rules.`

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

  const timeoutMsg = lang === 'it'
    ? `Il modello ${model} non ha risposto entro 24s. Riprova.`
    : `Model ${model} did not respond within 24s. Please retry.`
  const timeoutPromise = new Promise<never>((_, reject) =>
    setTimeout(
      () => reject(Object.assign(new Error(timeoutMsg), { name: 'LlmTimeout' })),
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
      title: lang === 'en' ? (r.episode.title_en ?? r.episode.title) : r.episode.title,
      wayback_url: r.episode.source.wayback_url,
      image_url: r.episode.source.image_url ?? null,
      snippet: r.episode.summary_short,
    }))

  return Response.json({ answer, citations, tts_text: makeTtsText(answer), suggestions: llmSuggestions, used_no_filter_fallback: usedNoFilterFallback, took_ms: Date.now() - start })
}
