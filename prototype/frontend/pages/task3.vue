<script setup lang="ts">
definePageMeta({ middleware: 'auth', layout: 'camera' })

import type { ChatApiResponse } from '~/composables/useChatSession'

const NFT_SPACES = [
  { nft_id: 'nft_de_donato',  label: 'Aula De Donato',  space_id: 'leo_de_donato' as string | null, campus_area: null as string | null },
  { nft_id: 'nft_leonardo',   label: 'Campus Leonardo', space_id: null             as string | null, campus_area: 'Leonardo' as string | null },
  { nft_id: 'nft_bovisa',     label: 'Campus Bovisa',   space_id: null             as string | null, campus_area: 'Bovisa' as string | null },
]
type NftSpace = typeof NFT_SPACES[number]

const config = useRuntimeConfig()
const apiBaseUrl = computed(() => config.public.apiBaseUrl || 'http://localhost:8787')
const { locale, t } = useLocale()

const { speech, tracker, episodeSpaces, messages, sending, errorMsg, draft, chatEl, scrollToBottom, sendMessage, startHold, endHold, onTextSubmit } = useChatSession(apiBaseUrl)

const showNotDetectedPrompt = ref(false)

const iframeReady = ref(false)
const arLoaded = ref(false)
const showFallback = ref(false)
const activeMarkerId = ref<string | null>(null)
const confidenceMap = ref<Record<string, number>>({})
const confirmedSpace = ref<NftSpace | null>(null)
const onboardingDone = ref(false)
let fallbackTimer: ReturnType<typeof setTimeout> | null = null

const haversineKm = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
  const R = 6371
  const dLat = (lat2 - lat1) * Math.PI / 180
  const dLon = (lon2 - lon1) * Math.PI / 180
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLon / 2) ** 2
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}


const userPosition = ref<{ lat: number; lon: number } | null>(null)
const gettingGpsForList = ref(false)

const nearestCampus = computed(() => {
  if (!userPosition.value) return null
  const { lat, lon } = userPosition.value
  let minDist = Infinity
  let nearest: string | null = null
  for (const s of episodeSpaces.spaces.value) {
    if (s.lat != null && s.lon != null && s.campus_area) {
      const d = haversineKm(lat, lon, s.lat, s.lon)
      if (d < minDist) { minDist = d; nearest = s.campus_area }
    }
  }
  return nearest
})

const nearbySpaces = computed(() => {
  const spaces = episodeSpaces.spaces.value
  if (!userPosition.value || !nearestCampus.value) return spaces
  const { lat, lon } = userPosition.value
  return [...spaces]
    .filter(s => s.campus_area === nearestCampus.value)
    .sort((a, b) => {
      const dA = (a.lat != null && a.lon != null) ? haversineKm(lat, lon, a.lat, a.lon) : Infinity
      const dB = (b.lat != null && b.lon != null) ? haversineKm(lat, lon, b.lat, b.lon) : Infinity
      return dA - dB
    })
})

// B2 - confidenza corrente del riconoscimento NFT (marker attivo o max tra i marker visti).
const recognitionConfidence = computed(() => {
  const m = confidenceMap.value
  if (activeMarkerId.value && m[activeMarkerId.value] != null) return m[activeMarkerId.value]
  const vals = Object.values(m)
  return vals.length ? Math.max(...vals) : 0
})

const openFallbackList = async () => {
  showNotDetectedPrompt.value = false
  gettingGpsForList.value = true
  if (navigator.geolocation && episodeSpaces.spaces.value.some(s => s.lat != null)) {
    await new Promise<void>(resolve => {
      navigator.geolocation.getCurrentPosition(
        pos => { userPosition.value = { lat: pos.coords.latitude, lon: pos.coords.longitude }; resolve() },
        () => resolve(),
        { timeout: 5000, maximumAge: 60000 },
      )
    })
  }
  gettingGpsForList.value = false
  showFallback.value = true
}

const selectFromFallback = (s: { space_id: string; human_label: string; campus_area: string }) => {
  const asNft: NftSpace = { nft_id: `manual_${s.space_id}`, label: s.human_label, space_id: s.space_id, campus_area: s.campus_area }
  confirmSpace(asNft, 'manual')
}

const selectCampus = (campusArea: string) => {
  const label = `Campus ${campusArea}`
  const asNft: NftSpace = { nft_id: `campus_${campusArea.toLowerCase()}`, label, space_id: null, campus_area: campusArea }
  confirmSpace(asNft, 'manual')
}

const clearSpace = () => {
  confirmedSpace.value = null
  errorMsg.value = null
  tracker.clear('spatial')
}

type SelectMethod = 'camera' | 'gps' | 'manual'

const confirmSpace = (space: NftSpace, method: SelectMethod = 'camera') => {
  if (confirmedSpace.value?.nft_id === space.nft_id) return
  showFallback.value = false
  showNotDetectedPrompt.value = false
  confirmedSpace.value = space
  if (space.space_id) tracker.setSpatial(space.space_id, space.label, space.campus_area ?? undefined)
  else if (space.campus_area) tracker.setCampus(space.campus_area)
  messages.value = []
  errorMsg.value = null
  sendNftIntro(space, method)
}

const sendNftIntro = async (space: NftSpace, method: SelectMethod = 'camera') => {
  if (sending.value) return
  sending.value = true
  errorMsg.value = null
  scrollToBottom()
  try {
    const res = await $fetch<ChatResponse>(`${apiBaseUrl.value}/chat`, {
      method: 'POST',
      body: {
        user_query: '',
        query_type: method === 'camera' ? 'nft_scan' : 'space_select',
        referent: { spatial: space.space_id ? { space_id: space.space_id } : { campus_area: space.campus_area! } },
        history: [],
        lang: locale.value,
      },
    })
    if (res.refuse) {
      messages.value.push({ role: 'assistant', content: t('no_episode_found', { reason: res.reason ? ': ' + res.reason : '' }) })
    } else {
      messages.value.push({ role: 'assistant', content: res.answer, citations: res.citations, suggestions: res.suggestions })
      scrollToBottom()
      if (res.tts_text) speech.speak(res.tts_text)
    }
  } catch (err: unknown) {
    const e = err as { data?: { error?: string; hint?: string }; message?: string }
    errorMsg.value = e?.data?.hint ?? e?.data?.error ?? e?.message ?? t('network_error')
  } finally { sending.value = false }
}

const onOnboardingDone = () => {
  onboardingDone.value = true
  speech.unlockAudio()
  iframeReady.value = true
  // Dopo 5s senza NFT rilevato: mostra prompt "non riesco". Non lancia GPS automatico.
  fallbackTimer = setTimeout(() => {
    if (!confirmedSpace.value) showNotDetectedPrompt.value = true
  }, 5000)
}

type ArMessage =
  | { type: 'arLoaded' }
  | { type: 'markerFound'; nftId: string }
  | { type: 'markerLost'; nftId: string }
  | { type: 'markerConfidence'; nftId: string; confidence: number }

const handleArMessage = (ev: MessageEvent) => {
  if (ev.origin !== window.location.origin) return
  const msg = ev.data as ArMessage
  if (!msg?.type) return
  if (msg.type === 'arLoaded') { arLoaded.value = true; return }
  if (msg.type === 'markerFound') {
    if (fallbackTimer) { clearTimeout(fallbackTimer); fallbackTimer = null }
    showNotDetectedPrompt.value = false
    activeMarkerId.value = msg.nftId
    return
  }
  if (msg.type === 'markerLost') { if (activeMarkerId.value === msg.nftId) activeMarkerId.value = null; return }
  if (msg.type === 'markerConfidence') {
    confidenceMap.value = { ...confidenceMap.value, [msg.nftId]: msg.confidence }
    if (msg.confidence >= 0.8) {
      const s = NFT_SPACES.find(x => x.nft_id === msg.nftId)
      if (s) confirmSpace(s)
    }
  }
}

onMounted(async () => {
  tracker.clear()
  window.addEventListener('message', handleArMessage)
  await episodeSpaces.load()
})
onUnmounted(() => {
  window.removeEventListener('message', handleArMessage)
  if (fallbackTimer) clearTimeout(fallbackTimer)
  speech.cancelSpeech()
})
</script>

<template>
  <div class="task3v">
    <OnboardingModal v-if="!onboardingDone" :task="3" @done="onOnboardingDone" />

    <iframe
      v-if="iframeReady"
      src="/ar-nft.html"
      allow="camera"
      referrerpolicy="same-origin"
      class="ar-frame"
      title="Scena AR - NFT tracking"
      tabindex="-1"
    />

    <div class="top-status">
      <template v-if="!arLoaded"><span class="status-idle">{{ t('ar_starting') }}</span></template>
      <template v-else-if="activeMarkerId">
        <span class="status-dot">●</span>
        <span class="status-label">{{ NFT_SPACES.find(s => s.nft_id === activeMarkerId)?.label }}</span>
        <span v-if="confidenceMap[activeMarkerId]" class="confidence-badge" :class="{ 'conf-low': confidenceMap[activeMarkerId] < 0.6, 'conf-mid': confidenceMap[activeMarkerId] >= 0.6 && confidenceMap[activeMarkerId] < 0.8, 'conf-high': confidenceMap[activeMarkerId] >= 0.8 }">
          {{ Math.round(confidenceMap[activeMarkerId] * 100) }}%
        </span>
      </template>
      <template v-else><span class="status-idle">{{ t('aim_at_plaque') }}</span></template>
      <button v-if="!tracker.fresh.value.spatial" type="button" class="status-list-btn" :aria-label="t('choose_space_list_label')" :disabled="gettingGpsForList" @click="openFallbackList">📋</button>
    </div>

    <div class="bottom-panel">
      <!-- Referent chips compatti -->
      <div v-if="tracker.fresh.value.spatial || tracker.fresh.value.temporal" class="referent-chips">
        <button v-if="tracker.fresh.value.spatial" type="button" class="chip" @click="clearSpace" :aria-label="t('remove_space_label', { label: tracker.fresh.value.spatial.human_label })">
          📍 {{ tracker.fresh.value.spatial.human_label }} <span class="chip-x">✕</span>
        </button>
        <button v-if="tracker.fresh.value.temporal" type="button" class="chip" @click="tracker.clear('temporal')" :aria-label="t('remove_period_filter')">
          🕐 {{ tracker.fresh.value.temporal.year_from }}-{{ tracker.fresh.value.temporal.year_to }} <span class="chip-x">✕</span>
        </button>
      </div>

      <!-- B2 - barra di confidenza durante il riconoscimento NFT, prima della conferma -->
      <div v-if="arLoaded && !confirmedSpace && recognitionConfidence > 0" class="nft-confidence" role="status">
        <div class="nft-confidence-row">
          <span>{{ t('recognizing_plaque') }}</span>
          <span class="nft-confidence-pct">{{ Math.round(recognitionConfidence * 100) }}%</span>
        </div>
        <div class="nft-confidence-track"><div class="nft-confidence-fill" :style="{ width: Math.round(recognitionConfidence * 100) + '%' }"></div></div>
      </div>

      <!-- Prompt "non riesco a individuare": appare dopo 5s senza NFT rilevato -->
      <div v-if="showNotDetectedPrompt && !tracker.fresh.value.spatial" class="not-detected-prompt">
        <button type="button" class="not-detected-btn" :disabled="gettingGpsForList" @click="openFallbackList">
          {{ gettingGpsForList ? t('searching_nearby') : t('plaque_not_detected') }}
        </button>
      </div>

      <!-- Lista manuale (ordinata per prossimita' GPS se disponibile) -->
      <div v-if="showFallback && !tracker.fresh.value.spatial" class="fallback-section">
        <div class="fallback-head">
          <p class="fallback-title">{{ t('choose_campus') }}</p>
          <button type="button" class="fallback-close" :aria-label="t('close_list_label')" @click="showFallback = false">✕</button>
        </div>
        <div class="fallback-list">
          <button type="button" class="fallback-btn fallback-campus-btn" @click="() => { speech.unlockAudio(); selectCampus('Leonardo') }">
            {{ t('all_leonardo') }}
          </button>
          <button type="button" class="fallback-btn fallback-campus-btn" @click="() => { speech.unlockAudio(); selectCampus('Bovisa') }">
            {{ t('all_bovisa') }}
          </button>
        </div>
        <p class="fallback-places-title">{{ userPosition ? t('nearby_positions') : t('choose_position') }}</p>
        <div class="fallback-list">
          <button v-for="s in nearbySpaces" :key="s.space_id" type="button" class="fallback-btn" @click="() => { speech.unlockAudio(); selectFromFallback(s) }">{{ s.human_label }}</button>
        </div>
      </div>

      <!-- Chat -->
      <div ref="chatEl" class="chat" aria-live="polite">
        <template v-for="(m, i) in messages" :key="i">
          <div v-if="m.role === 'system'" class="system-notice">{{ m.content }}</div>
          <template v-else>
            <ChatMessage :role="m.role" :content="m.content" :citations="m.citations" />
            <div
              v-if="m.role === 'assistant' && m.suggestions?.length && i === messages.length - 1 && !sending"
              class="suggestions"
            >
              <button
                v-for="s in m.suggestions"
                :key="s"
                type="button"
                class="suggestion-btn"
                @click="() => { speech.unlockAudio(); sendMessage(s) }"
              >{{ s }}</button>
            </div>
          </template>
        </template>
        <div v-if="sending" class="thinking-row">
          <span class="thinking-dot" /><span class="thinking-dot" /><span class="thinking-dot" />
        </div>
        <p v-if="messages.length === 0 && !sending && !showFallback && !showNotDetectedPrompt && tracker.fresh.value.spatial" class="chat-hint">{{ t('ar_chat_hint') }}</p>
      </div>

      <div v-if="speech.isSpeaking.value" class="audio-bar">
        <span class="audio-status" aria-hidden="true">{{ t('audio_playing') }}</span>
        <button type="button" class="btn btn-stop" :aria-label="t('stop_audio_label')" @click="speech.cancelSpeech">
          {{ t('stop_audio_btn') }}
        </button>
      </div>

      <div v-if="errorMsg" class="error">{{ errorMsg }}</div>
      <p v-if="!speech.supported.value.tts" class="tts-warn">{{ t('tts_unavailable') }}</p>

      <form v-if="tracker.fresh.value.spatial" class="input-bar" @submit="onTextSubmit">
        <input v-model="draft" type="text" class="text-input" :placeholder="t('message_placeholder')" :disabled="sending">
        <button type="submit" class="btn btn-primary" :disabled="sending || !draft.trim()">{{ sending ? '…' : t('send_btn') }}</button>
        <span class="lang-badge" :aria-label="t('voice_lang_label')" :title="t('voice_lang_label')">🎙 {{ locale === 'it' ? 'IT' : 'EN' }}</span>
        <button
          type="button"
          :class="['mic', { active: speech.isListening.value }]"
          :disabled="sending"
          :aria-label="t('hold_to_speak_label')"
          @pointerdown.prevent="startHold"
          @pointerup="endHold"
          @pointercancel="endHold"
          @contextmenu.prevent
        >
          <span v-if="speech.isListening.value">●</span><span v-else>🎙</span>
        </button>
      </form>
      <p v-if="speech.isListening.value && tracker.fresh.value.spatial" class="mic-hint">{{ t('press_again_to_stop') }}</p>
      <p v-if="speech.notHeard.value" class="mic-hint mic-hint-warn">{{ t('asr_not_heard') }}</p>
    </div>
  </div>
</template>

<style scoped>
.task3v { position: absolute; inset: 0; overflow: hidden; }
.ar-frame { position: absolute; inset: 0; width: 100%; height: 100%; border: none; background: #000; }

.top-status { position: absolute; top: 0.75rem; left: 50%; transform: translateX(-50%); z-index: 10; display: flex; align-items: center; gap: 0.4rem; padding: 0.45rem 1rem; border-radius: 20px; background: rgba(10,10,20,0.55); backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px); border: 1px solid rgba(255,255,255,0.12); color: #fff; font-size: 0.875rem; white-space: nowrap; max-width: calc(100vw - 5rem); }
.status-list-btn { background: none; border: 1px solid rgba(255,255,255,0.25); border-radius: 6px; color: rgba(255,255,255,0.7); font-size: 0.8rem; cursor: pointer; padding: 0.1rem 0.35rem; line-height: 1.4; transition: background 0.15s, color 0.15s; margin-left: 0.35rem; flex-shrink: 0; }
.status-list-btn:hover { background: rgba(255,255,255,0.12); color: #fff; }
.status-dot { color: #6fcf97; font-size: 0.65rem; }
.status-label { font-weight: 500; }
.status-idle { color: rgba(255,255,255,0.65); }
.confidence-badge { padding: 0.15rem 0.45rem; border-radius: 20px; font-size: 0.7rem; font-weight: 700; }
.conf-low { background: rgba(210,48,48,0.3); color: #ffcdd2; }
.conf-mid { background: rgba(201,162,39,0.3); color: #fde68a; }
.conf-high { background: rgba(45,106,63,0.4); color: #86efac; }

/* B2 - barra di confidenza riconoscimento NFT */
.nft-confidence { flex-shrink: 0; display: flex; flex-direction: column; gap: 0.3rem; padding: 0.5rem 0.75rem; border: 1px solid rgba(255,255,255,0.15); border-radius: 10px; background: rgba(255,255,255,0.06); }
.nft-confidence-row { display: flex; align-items: center; justify-content: space-between; font-size: 0.8rem; color: rgba(255,255,255,0.8); }
.nft-confidence-pct { font-weight: 700; }
.nft-confidence-track { height: 6px; border-radius: 3px; background: rgba(255,255,255,0.15); overflow: hidden; }
.nft-confidence-fill { height: 100%; background: linear-gradient(90deg, #c9a227, #86efac); border-radius: 3px; transition: width 0.25s ease; }

.bottom-panel { position: absolute; bottom: 0; left: 0; right: 0; z-index: 10; background: linear-gradient(to top, rgba(10,10,20,0.92) 0%, rgba(10,10,20,0.78) 65%, rgba(10,10,20,0) 100%); backdrop-filter: blur(16px); -webkit-backdrop-filter: blur(16px); padding: 2rem 1rem 1.25rem; display: flex; flex-direction: column; gap: 0.6rem; max-height: 55vh; }

.referent-chips { display: flex; flex-wrap: wrap; gap: 0.35rem; flex-shrink: 0; }
.chip { display: inline-flex; align-items: center; gap: 0.3rem; font-size: 0.75rem; color: rgba(255,255,255,0.65); background: rgba(255,255,255,0.08); border: 1px solid rgba(255,255,255,0.12); border-radius: 20px; padding: 0.2rem 0.6rem; cursor: pointer; transition: background 0.15s, border-color 0.15s; }
.chip:hover { background: rgba(255,255,255,0.14); border-color: rgba(255,255,255,0.25); }
.chip-x { opacity: 0.5; font-size: 0.6rem; }

.not-detected-prompt { flex-shrink: 0; }
.not-detected-btn { width: 100%; padding: 0.65rem 0.9rem; border-radius: 10px; border: 1px solid rgba(255,215,0,0.35); background: rgba(255,215,0,0.12); color: rgba(255,255,255,0.85); font-size: 0.85rem; cursor: pointer; text-align: center; transition: background 0.15s; }
.not-detected-btn:hover:not(:disabled) { background: rgba(255,215,0,0.2); }
.not-detected-btn:disabled { opacity: 0.6; cursor: wait; }

.fallback-section { flex-shrink: 0; border: 1px solid rgba(255,255,255,0.15); border-radius: 10px; padding: 0.75rem; display: flex; flex-direction: column; gap: 0.4rem; max-height: 40vh; overflow-y: auto; }
.fallback-head { display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; }
.fallback-title { font-size: 0.8rem; color: rgba(255,255,255,0.6); margin: 0; }
.fallback-close { background: rgba(255,255,255,0.1); border: 1px solid rgba(255,255,255,0.2); border-radius: 6px; color: rgba(255,255,255,0.8); width: 26px; height: 26px; font-size: 0.8rem; cursor: pointer; flex-shrink: 0; display: inline-flex; align-items: center; justify-content: center; line-height: 1; transition: background 0.15s; }
.fallback-close:hover { background: rgba(255,255,255,0.2); color: #fff; }
.fallback-list { display: flex; flex-direction: column; gap: 0.35rem; }
.fallback-btn { padding: 0.5rem 0.75rem; border-radius: 8px; border: 1px solid rgba(255,255,255,0.2); background: rgba(255,255,255,0.08); color: #fff; font-size: 0.85rem; cursor: pointer; text-align: left; transition: background 0.15s; }
.fallback-btn:hover { background: rgba(255,255,255,0.15); }
.fallback-campus-btn { background: rgba(90,60,200,0.22); border-color: rgba(150,120,255,0.35); font-weight: 500; }
.fallback-campus-btn:hover { background: rgba(90,60,200,0.38); }
.fallback-places-title { font-size: 0.75rem; color: rgba(255,255,255,0.5); margin: 0.35rem 0 0; font-weight: 500; border-top: 1px solid rgba(255,255,255,0.1); padding-top: 0.5rem; }

.chat { flex: 1; min-height: 0; overflow-y: auto; display: flex; flex-direction: column; gap: 0.5rem; scroll-behavior: smooth; }
.chat-hint { color: rgba(255,255,255,0.45); font-size: 0.875rem; margin: 0; font-style: italic; }
.thinking-row { display: flex; gap: 5px; padding: 0.35rem 0; align-items: center; flex-shrink: 0; }
.thinking-dot { width: 6px; height: 6px; border-radius: 50%; background: rgba(255,255,255,0.5); animation: pulse 1.2s ease-in-out infinite; }
.thinking-dot:nth-child(2) { animation-delay: 0.2s; }
.thinking-dot:nth-child(3) { animation-delay: 0.4s; }
@keyframes pulse { 0%, 80%, 100% { opacity: 0.2; transform: scale(0.8); } 40% { opacity: 1; transform: scale(1); } }
.chat :deep(.msg-assistant) { background: rgba(255,255,255,0.1) !important; color: #e8e6f5 !important; border-color: rgba(255,255,255,0.15) !important; }
.chat :deep(.msg-user) { background: rgba(58,58,140,0.75) !important; color: #fff !important; }
.chat :deep(.msg-role) { color: rgba(255,255,255,0.55) !important; opacity: 1 !important; }

.suggestions { display: flex; flex-wrap: wrap; gap: 0.35rem; padding: 0.1rem 0; }
.suggestion-btn { font-size: 0.8rem; padding: 0.3rem 0.8rem; border-radius: 20px; border: 1px solid rgba(255,255,255,0.18); background: rgba(255,255,255,0.07); color: rgba(255,255,255,0.7); cursor: pointer; transition: background 0.15s, border-color 0.15s; text-align: left; }
.suggestion-btn:hover { background: rgba(255,255,255,0.14); border-color: rgba(255,255,255,0.35); color: #fff; }
.system-notice { font-size: 0.72rem; color: rgba(255,255,255,0.4); padding: 0.15rem 0.6rem; border-left: 2px solid rgba(255,255,255,0.18); font-style: italic; margin: 0.1rem 0; }

.error { padding: 0.5rem 0.75rem; background: rgba(210,48,48,0.25); border: 1px solid rgba(210,48,48,0.5); border-radius: 8px; color: #ffcdd2; font-size: 0.875rem; flex-shrink: 0; }
.input-bar { display: flex; gap: 0.5rem; align-items: center; flex-shrink: 0; }
.mic { width: 46px; height: 46px; border-radius: 50%; border: 1.5px solid rgba(255,255,255,0.7); background: rgba(255,255,255,0.1); color: #fff; font-size: 1.2rem; cursor: pointer; flex-shrink: 0; display: inline-flex; align-items: center; justify-content: center; touch-action: none; -webkit-touch-callout: none; -webkit-user-select: none; user-select: none; }
.mic.active { background: #d23030; border-color: #d23030; animation: mic-ring 1s ease-in-out infinite; }
@keyframes mic-ring { 0%, 100% { box-shadow: 0 0 0 0 rgba(210,48,48,0.5); } 50% { box-shadow: 0 0 0 8px rgba(210,48,48,0); } }
.mic:disabled { opacity: 0.4; cursor: not-allowed; }
.lang-badge { display: inline-flex; align-items: center; gap: 0.2rem; font-size: 0.72rem; font-weight: 600; padding: 0.25rem 0.5rem; border-radius: 8px; border: 1px solid rgba(255,255,255,0.2); background: rgba(255,255,255,0.1); color: rgba(255,255,255,0.85); flex-shrink: 0; white-space: nowrap; }
.text-input { flex: 1; padding: 0.6rem 0.9rem; border: 1px solid rgba(255,255,255,0.2); border-radius: 10px; font-size: 1rem; background: rgba(255,255,255,0.1); color: #fff; }
.text-input::placeholder { color: rgba(255,255,255,0.45); }
.btn { padding: 0.55rem 1rem; border-radius: 8px; border: 1px solid rgba(255,255,255,0.25); background: rgba(255,255,255,0.1); color: #fff; cursor: pointer; font-size: 0.9rem; }
.btn-primary { background: rgba(58,58,140,0.85); border-color: rgba(100,100,200,0.5); }
.btn:disabled { opacity: 0.4; cursor: not-allowed; }
.btn-stop { background: #d23030; color: #fff; border-color: #d23030; }
.audio-bar { display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; padding: 0.5rem 0.85rem; border: 1px solid rgba(255,255,255,0.15); background: rgba(255,255,255,0.06); border-radius: 10px; font-size: 0.875rem; flex-shrink: 0; }
.audio-status { color: rgba(255,255,255,0.65); }
.mic-hint { font-size: 0.72rem; color: rgba(255,255,255,0.55); text-align: center; margin: 0; flex-shrink: 0; }
.mic-hint-warn { color: rgba(251, 191, 36, 0.95); }
.tts-warn { font-size: 0.75rem; color: rgba(251,191,36,0.85); margin: 0; flex-shrink: 0; }
</style>
