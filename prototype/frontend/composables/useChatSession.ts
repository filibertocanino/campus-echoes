import type { Ref } from 'vue'
import { useLocale } from '~/composables/useLocale'

export interface ChatCitation {
  episode_id: string
  title: string
  wayback_url?: string | null
  snippet?: string
}

export interface ChatMessage {
  role: 'user' | 'assistant' | 'system'
  content: string
  citations?: ChatCitation[]
  suggestions?: string[]
}

export interface ChatApiResponse {
  answer: string
  citations: ChatCitation[]
  tts_text: string
  suggestions?: string[]
  refuse?: boolean
  reason?: string
  used_no_filter_fallback?: boolean
}

export function useChatSession(apiBaseUrl: Ref<string>, options?: { onBeforeSend?: () => void }) {
  const { locale, t } = useLocale()
  const speech = useSpeech()
  const tracker = useReferentTracker()
  const episodeSpaces = useEpisodeSpaces()
  const { parseVoiceSlots, parseSpatialSlot } = useFusion()

  const messages = ref<ChatMessage[]>([])
  const sending = ref(false)
  const errorMsg = ref<string | null>(null)
  const draft = ref('')
  const chatEl = ref<HTMLElement | null>(null)

  const scrollToBottom = () =>
    nextTick(() => { if (chatEl.value) chatEl.value.scrollTop = chatEl.value.scrollHeight })

  const sendMessage = async (query: string) => {
    if (!query.trim() || sending.value) return
    options?.onBeforeSend?.()
    sending.value = true
    errorMsg.value = null

    const history = messages.value
      .filter(m => m.role !== 'system')
      .map(m => ({ role: m.role as 'user' | 'assistant', content: m.content }))

    const slots = parseVoiceSlots(query)
    if (slots.temporal) tracker.setTemporal(slots.temporal)
    const prevSpatial = tracker.fresh.value.spatial
    const spatial = parseSpatialSlot(query, episodeSpaces.spaces.value)
    if (spatial) {
      if (spatial.space_id) tracker.setSpatial(spatial.space_id, spatial.human_label, spatial.campus_area ?? undefined)
      else if (spatial.campus_area) tracker.setCampus(spatial.campus_area)
      if (prevSpatial && prevSpatial.human_label !== spatial.human_label) {
        messages.value.push({ role: 'system', content: t('filter_space_update', { label: spatial.human_label }) })
      }
    }

    messages.value.push({ role: 'user', content: query })
    scrollToBottom()

    try {
      const res = await $fetch<ChatApiResponse>(`${apiBaseUrl.value}/chat`, {
        method: 'POST',
        body: { user_query: query, referent: tracker.toChatReferent.value, history, lang: locale.value },
      })

      if (res.refuse) {
        messages.value.push({
          role: 'assistant',
          content: t('no_episode_found', { reason: res.reason ? ': ' + res.reason : '' }),
        })
        scrollToBottom()
        return
      }

      if (res.used_no_filter_fallback && tracker.fresh.value.temporal) {
        tracker.clear('temporal')
        messages.value.push({ role: 'system', content: t('period_filter_removed') })
      }

      messages.value.push({ role: 'assistant', content: res.answer, citations: res.citations, suggestions: res.suggestions })
      scrollToBottom()
      if (res.tts_text) speech.speak(res.tts_text)
    } catch (err: unknown) {
      const errObj = err as { data?: { error?: string; hint?: string; llm_status?: number }; message?: string }
      const apiError = errObj?.data?.error
      const hint = errObj?.data?.hint
      if (apiError === 'llm_failed') {
        const status = errObj?.data?.llm_status
        errorMsg.value = t('ai_rejected', { status: status ? ` (${status})` : '', hint: hint ?? (locale.value === 'it' ? 'Riprova tra qualche secondo.' : 'Please try again in a moment.') })
      } else {
        errorMsg.value = hint ?? apiError ?? errObj?.message ?? t('network_error')
      }
      messages.value.pop()
    } finally {
      sending.value = false
    }
  }

  // C1 (F2): cooldown anti doppio-tap dopo il rilascio del microfono (hold-to-talk su touch).
  let micCooldownUntil = 0
  const startHold = async () => {
    if (speech.isListening.value || sending.value) return
    if (Date.now() < micCooldownUntil) return
    errorMsg.value = null
    speech.unlockAudio()
    if (!speech.supported.value.asr) {
      errorMsg.value = t('asr_unavailable_short')
      return
    }
    speech.playTone(880)
    try {
      const r = await speech.startListening()
      speech.playTone(660)
      if (!r.transcript.trim()) { speech.flashNotHeard(); return }
      await sendMessage(r.transcript)
    } catch (e: unknown) {
      // 'asr_stopped' = hold rilasciato senza parlato / nessun suono captato: feedback leggero
      // "non ho sentito" (F1) invece del silenzio totale. Gli altri errori restano notificati.
      if ((e as Error)?.message === 'asr_stopped') {
        speech.flashNotHeard()
      } else {
        errorMsg.value = t('mic_problem', { msg: (e as Error)?.message ?? '' })
      }
    }
  }

  const endHold = () => {
    if (speech.isListening.value) speech.stopListening()
    micCooldownUntil = Date.now() + 300
  }

  const onTextSubmit = (e: Event) => {
    e.preventDefault()
    speech.unlockAudio()
    const q = draft.value
    draft.value = ''
    sendMessage(q)
  }

  return {
    speech, tracker, episodeSpaces,
    messages, sending, errorMsg, draft, chatEl,
    scrollToBottom, sendMessage, startHold, endHold, onTextSubmit,
  }
}
