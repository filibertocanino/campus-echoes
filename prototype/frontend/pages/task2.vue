<script setup lang="ts">
definePageMeta({ middleware: 'auth', layout: 'camera' })

import jsQR from 'jsqr'
import type { ChatApiResponse } from '~/composables/useChatSession'

const config = useRuntimeConfig()
const apiBaseUrl = computed(() => config.public.apiBaseUrl || 'http://localhost:8787')
const { locale, t } = useLocale()

let qrTimeoutId: ReturnType<typeof setTimeout> | null = null

const episodeTitles = useEpisodeTitles()
const { speech, tracker, episodeSpaces, messages, sending, errorMsg, draft, chatEl, scrollToBottom, sendMessage, startHold, endHold, onTextSubmit } = useChatSession(apiBaseUrl, {
  onBeforeSend: () => { if (qrTimeoutId) { clearTimeout(qrTimeoutId); qrTimeoutId = null } },
})
const { parseQrPayload } = useFusion()

const onboardingDone = ref(false)

const videoEl = ref<HTMLVideoElement | null>(null)
const canvasEl = ref<HTMLCanvasElement | null>(null)
const stream = ref<MediaStream | null>(null)
const cameraError = ref<string | null>(null)
const scanning = ref(false)

const spatialLabel = computed(() => tracker.fresh.value.spatial?.human_label ?? null)

let rafId: number | null = null
const detectedQrLabel = ref<string | null>(null)
let lastScannedQrData: string | null = null
let detectedLabelTimer: ReturnType<typeof setTimeout> | null = null
const showFallback = ref(false)
const scanLoading = ref(false)
const showNotDetectedPrompt = ref(false)
const userPosition = ref<{ lat: number; lon: number } | null>(null)
const gettingGpsForList = ref(false)

const haversineKm = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
  const R = 6371
  const dLat = (lat2 - lat1) * Math.PI / 180
  const dLon = (lon2 - lon1) * Math.PI / 180
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLon / 2) ** 2
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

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

const clearContext = () => {
  tracker.clear()
  messages.value = []
  errorMsg.value = null
  showFallback.value = false
  showNotDetectedPrompt.value = false
  userPosition.value = null
  lastScannedQrData = null
  if (qrTimeoutId) { clearTimeout(qrTimeoutId); qrTimeoutId = null }
  if (scanning.value) startQrRepairTimer()
}

const selectFromFallback = (s: { space_id: string; human_label: string; campus_area: string }) => {
  showFallback.value = false
  showNotDetectedPrompt.value = false
  messages.value = []
  errorMsg.value = null
  tracker.clear('episode')
  tracker.setSpatial(s.space_id, s.human_label, s.campus_area)
  sendSpaceIntro()
}

const selectCampus = (campusArea: string) => {
  showFallback.value = false
  showNotDetectedPrompt.value = false
  messages.value = []
  errorMsg.value = null
  tracker.clear('episode')
  tracker.setCampus(campusArea)
  sendSpaceIntro()
}

const sendSpaceIntro = async () => {
  if (sending.value) return
  sending.value = true
  errorMsg.value = null
  scrollToBottom()
  try {
    const res = await $fetch<ChatResponse>(`${apiBaseUrl.value}/chat`, {
      method: 'POST',
      body: { user_query: '', query_type: 'space_select', referent: tracker.toChatReferent.value, history: [], lang: locale.value },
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

const startCamera = async () => {
  cameraError.value = null
  try {
    stream.value = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: 'environment' } },
      audio: false,
    })
    if (videoEl.value) {
      videoEl.value.srcObject = stream.value
      await videoEl.value.play()
      scanning.value = true
      tickScan()
    }
  }
  catch (err: unknown) {
    cameraError.value = (err as Error)?.message ?? 'Impossibile accedere alla camera'
    scanning.value = false
  }
}

const stopCamera = () => {
  scanning.value = false
  if (rafId) cancelAnimationFrame(rafId)
  rafId = null
  stream.value?.getTracks().forEach(t => t.stop())
  stream.value = null
}

const tickScan = () => {
  if (!scanning.value || !videoEl.value || !canvasEl.value) return
  const v = videoEl.value
  const c = canvasEl.value
  if (v.readyState >= v.HAVE_CURRENT_DATA && v.videoWidth > 0) {
    c.width = v.videoWidth
    c.height = v.videoHeight
    const ctx = c.getContext('2d', { willReadFrequently: true })
    if (ctx) {
      ctx.drawImage(v, 0, 0, c.width, c.height)
      const img = ctx.getImageData(0, 0, c.width, c.height)
      const code = jsQR(img.data, img.width, img.height, { inversionAttempts: 'dontInvert' })
      if (code?.data) {
        const qr = parseQrPayload(code.data)
        if (qr) {
          const isDuplicate = code.data === lastScannedQrData
          const isAlreadyActive = qr.episodeId != null && qr.episodeId === tracker.fresh.value.episode?.episode_id
          if (!isDuplicate && !isAlreadyActive) {
            // Flash titolo episodio per 600ms poi torna a idle
            const title = episodeTitles.titleFor(qr.episodeId)
            if (title) {
              detectedQrLabel.value = title
              if (detectedLabelTimer) clearTimeout(detectedLabelTimer)
              detectedLabelTimer = setTimeout(() => { detectedQrLabel.value = null }, 600)
            }
            lastScannedQrData = code.data
            showFallback.value = false
            showNotDetectedPrompt.value = false
            messages.value = []
            tracker.setSpatial(qr.spaceId, episodeSpaces.labelFor(qr.spaceId), episodeSpaces.campusFor(qr.spaceId))
            tracker.setEpisode(qr.episodeId)
            if (qrTimeoutId) { clearTimeout(qrTimeoutId); qrTimeoutId = null }
            scanLoading.value = true
            sendQrScan(qr.episodeId, qr.spaceId)
          }
        }
      }
    }
  }
  rafId = requestAnimationFrame(tickScan)
}

const sendQrScan = async (episodeId: string, spaceId: string) => {
  if (sending.value) return
  sending.value = true
  errorMsg.value = null
  scrollToBottom()
  try {
    const res = await $fetch<ChatResponse>(`${apiBaseUrl.value}/chat`, {
      method: 'POST',
      body: {
        user_query: '',
        query_type: 'qr_scan',
        referent: { episode: { episode_id: episodeId }, spatial: { space_id: spaceId } },
        history: [],
        lang: locale.value,
      },
    })
    if (res.answer) {
      messages.value.push({ role: 'assistant', content: res.answer, citations: res.citations, suggestions: res.suggestions })
      scrollToBottom()
      if (res.tts_text) speech.speak(res.tts_text)
    }
  } catch (err: unknown) {
    const e = err as { data?: { hint?: string }; message?: string }
    errorMsg.value = e?.data?.hint ?? e?.message ?? t('network_error')
  } finally { sending.value = false; scanLoading.value = false }
}

const onOnboardingDone = () => {
  onboardingDone.value = true
  speech.unlockAudio()
  startCamera()
  startQrRepairTimer()
}

const startQrRepairTimer = () => {
  qrTimeoutId = setTimeout(() => {
    if (!spatialLabel.value) showNotDetectedPrompt.value = true
  }, 5000)
}

watch(() => spatialLabel.value, (label) => {
  if (label) {
    if (qrTimeoutId) { clearTimeout(qrTimeoutId); qrTimeoutId = null }
    showNotDetectedPrompt.value = false
    showFallback.value = false
  }
})

onMounted(async () => {
  tracker.clear()
  await Promise.all([episodeSpaces.load(), episodeTitles.load()])
  // Camera e timer QR partono solo dopo onboarding (vedi onOnboardingDone)
})

onUnmounted(() => {
  stopCamera()
  if (qrTimeoutId) clearTimeout(qrTimeoutId)
  speech.cancelSpeech()
})
</script>

<template>
  <div class="task2">
    <OnboardingModal v-if="!onboardingDone" :task="2" @done="onOnboardingDone" />
    <!-- ── Camera full-screen ── -->
    <div class="scene">
      <video ref="videoEl" class="video" playsinline muted />
      <canvas ref="canvasEl" class="canvas-hidden" />
    </div>

    <!-- ── Overlay superiore: stato scanning continuo ── -->
    <div class="top-status">
      <template v-if="detectedQrLabel">
        <span class="status-dot" aria-hidden="true">●</span>
        <span class="status-label">{{ detectedQrLabel.length > 15 ? detectedQrLabel.slice(0, 15) + '…' : detectedQrLabel }}</span>
      </template>
      <template v-else>
        <span class="status-idle">{{ t('qr_scanning') }}</span>
      </template>
      <button v-if="!tracker.fresh.value.spatial" type="button" class="status-list-btn" :aria-label="t('choose_space_list_label')" :disabled="gettingGpsForList" @click="openFallbackList">📋</button>
    </div>

    <!-- ── Spinner riconoscimento: dal QR letto all'inizio del TTS (B2) ── -->
    <div v-if="scanLoading" class="scan-loading" role="status">
      <span class="scan-spinner" aria-hidden="true"></span>
      <span class="scan-loading-text">{{ t('searching_event_info') }}</span>
    </div>

    <!-- ── Overlay inferiore: referent chips + fallback + chat + input ── -->
    <div class="bottom-panel">
      <!-- Prompt "non riesco a trovare il QR": appare dopo 5s senza scan -->
      <div v-if="showNotDetectedPrompt && !spatialLabel" class="not-detected-prompt">
        <button type="button" class="not-detected-btn" :disabled="gettingGpsForList" @click="openFallbackList">
          {{ gettingGpsForList ? t('searching_nearby') : t('qr_not_detected') }}
        </button>
      </div>

      <!-- Lista manuale (ordinata per prossimita' GPS se disponibile) -->
      <div v-if="showFallback && !spatialLabel" class="fallback-section">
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

      <!-- Referent chips compatti -->
      <div v-if="tracker.fresh.value.spatial || tracker.fresh.value.temporal" class="referent-chips">
        <button v-if="tracker.fresh.value.spatial" type="button" class="chip" @click="tracker.clear('spatial')" :aria-label="t('remove_space_label', { label: spatialLabel ?? '' })">
          📍 {{ spatialLabel }} <span class="chip-x">✕</span>
        </button>
        <button v-if="tracker.fresh.value.temporal" type="button" class="chip" @click="tracker.clear('temporal')" :aria-label="t('remove_period_filter')">
          🕐 {{ tracker.fresh.value.temporal.year_from }}-{{ tracker.fresh.value.temporal.year_to }} <span class="chip-x">✕</span>
        </button>
      </div>

      <!-- Chat -->
      <div ref="chatEl" class="chat" aria-live="polite">
        <template v-for="(m, i) in messages" :key="i">
          <div v-if="m.role === 'system'" class="system-notice">{{ m.content }}</div>
          <template v-else>
            <ChatMessage
              :role="m.role"
              :content="m.content"
              :citations="m.citations"
            />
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
        <p v-if="messages.length === 0 && !sending && !showFallback && !showNotDetectedPrompt && tracker.fresh.value.spatial" class="chat-hint">
          {{ t('qr_chat_hint') }}
        </p>
      </div>

      <div v-if="speech.isSpeaking.value" class="audio-bar">
        <span class="audio-status" aria-hidden="true">{{ t('audio_playing') }}</span>
        <button type="button" class="btn btn-stop" :aria-label="t('stop_audio_label')" @click="speech.cancelSpeech">
          {{ t('stop_audio_btn') }}
        </button>
      </div>

      <div v-if="errorMsg" class="error">{{ errorMsg }}</div>
      <p v-if="!speech.supported.value.tts" class="tts-warn">{{ t('tts_unavailable') }}</p>

      <!-- Input bar -->
      <form v-if="tracker.fresh.value.spatial" class="input-bar" @submit="onTextSubmit">
        <input
          v-model="draft"
          type="text"
          class="text-input"
          :placeholder="t('message_placeholder')"
          :disabled="sending"
        >
        <button type="submit" class="btn btn-primary" :disabled="sending || !draft.trim()">
          {{ sending ? '…' : t('send_btn') }}
        </button>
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
          <span v-if="speech.isListening.value">●</span>
          <span v-else>🎙</span>
        </button>
      </form>
      <p v-if="speech.isListening.value && tracker.fresh.value.spatial" class="mic-hint">{{ t('press_again_to_stop') }}</p>
      <p v-if="speech.notHeard.value" class="mic-hint mic-hint-warn">{{ t('asr_not_heard') }}</p>
    </div>

    <!-- ── Errore camera: overlay floating card ── -->
    <div v-if="cameraError" class="error-overlay" role="alert">
      <div class="error-card">
        <p class="error-title">{{ t('camera_unavailable_title') }}</p>
        <p class="error-msg">{{ cameraError }}</p>
        <button type="button" class="btn btn-list" :disabled="gettingGpsForList" @click="() => { cameraError = null; openFallbackList() }">
          {{ gettingGpsForList ? t('searching_nearby') : t('select_from_list_btn') }}
        </button>
      </div>
    </div>

  </div>
</template>

<style scoped>
/* ── Contenitore full-bleed ── */
.task2 {
  position: absolute;
  inset: 0;
  overflow: hidden;
}

/* ── Camera ── */
.scene {
  position: absolute;
  inset: 0;
}
.video {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.canvas-hidden { display: none; }

/* ── Overlay superiore ── */
.top-status {
  position: absolute;
  top: 0.75rem;
  left: 50%;
  transform: translateX(-50%);
  z-index: 10;
  display: flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.45rem 1rem;
  border-radius: 20px;
  background: rgba(10, 10, 20, 0.55);
  backdrop-filter: blur(12px) saturate(120%);
  -webkit-backdrop-filter: blur(12px) saturate(120%);
  border: 1px solid rgba(255, 255, 255, 0.12);
  color: #fff;
  font-size: 0.875rem;
  white-space: nowrap;
  max-width: calc(100vw - 2rem);
}
.status-dot { color: #6fcf97; font-size: 0.65rem; }
.status-idle { color: rgba(255,255,255,0.65); }
.status-label { font-weight: 500; }
.status-list-btn { background: none; border: 1px solid rgba(255,255,255,0.25); border-radius: 6px; color: rgba(255,255,255,0.7); font-size: 0.8rem; cursor: pointer; padding: 0.1rem 0.35rem; line-height: 1.4; transition: background 0.15s, color 0.15s; margin-left: 0.35rem; flex-shrink: 0; }
.status-list-btn:hover { background: rgba(255,255,255,0.12); color: #fff; }

/* B2 - spinner riconoscimento QR */
.scan-loading { position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); z-index: 12; display: flex; align-items: center; gap: 0.6rem; padding: 0.7rem 1.1rem; border-radius: 14px; background: rgba(10,10,20,0.7); backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px); border: 1px solid rgba(255,255,255,0.15); color: #fff; font-size: 0.9rem; max-width: calc(100vw - 3rem); text-align: center; }
.scan-spinner { width: 18px; height: 18px; border: 2px solid rgba(255,255,255,0.3); border-top-color: #fff; border-radius: 50%; animation: scan-spin 0.8s linear infinite; flex-shrink: 0; }
@keyframes scan-spin { to { transform: rotate(360deg); } }

/* ── Pannello basso ── */
.bottom-panel {
  position: absolute;
  bottom: 0; left: 0; right: 0;
  z-index: 10;
  background: linear-gradient(
    to top,
    rgba(10, 10, 20, 0.92) 0%,
    rgba(10, 10, 20, 0.78) 65%,
    rgba(10, 10, 20, 0) 100%
  );
  backdrop-filter: blur(16px) saturate(110%);
  -webkit-backdrop-filter: blur(16px) saturate(110%);
  padding: 2rem 1rem 1.25rem;
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
  max-height: 55vh;
}

/* Referent chips */
.referent-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
}
.chip {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  font-size: 0.75rem;
  color: rgba(255, 255, 255, 0.65);
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 20px;
  padding: 0.2rem 0.6rem;
  cursor: pointer;
  transition: background 0.15s, border-color 0.15s;
}
.chip:hover { background: rgba(255,255,255,0.14); border-color: rgba(255,255,255,0.25); }
.chip-x { opacity: 0.5; font-size: 0.6rem; }

/* Chat nel pannello scuro */
.chat {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  scroll-behavior: smooth;
}
.chat-hint {
  color: rgba(255, 255, 255, 0.45);
  font-size: 0.875rem;
  margin: 0;
  font-style: italic;
}

.thinking-row {
  display: flex;
  gap: 5px;
  padding: 0.35rem 0;
  align-items: center;
}
.thinking-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.5);
  animation: pulse 1.2s ease-in-out infinite;
}
.thinking-dot:nth-child(2) { animation-delay: 0.2s; }
.thinking-dot:nth-child(3) { animation-delay: 0.4s; }
@keyframes pulse {
  0%, 80%, 100% { opacity: 0.2; transform: scale(0.8); }
  40% { opacity: 1; transform: scale(1); }
}

/* Override colori messaggi chat per sfondo scuro */
.chat :deep(.msg-assistant) {
  background: rgba(255, 255, 255, 0.1) !important;
  color: #e8e6f5 !important;
  border-color: rgba(255, 255, 255, 0.15) !important;
}
.chat :deep(.msg-user) {
  background: rgba(58, 58, 140, 0.75) !important;
  color: #fff !important;
}
.chat :deep(.msg-role) {
  color: rgba(255, 255, 255, 0.55) !important;
  opacity: 1 !important;
}

.error {
  padding: 0.5rem 0.75rem;
  background: rgba(210, 48, 48, 0.25);
  border: 1px solid rgba(210, 48, 48, 0.5);
  border-radius: 8px;
  color: #ffcdd2;
  font-size: 0.875rem;
}

.tts-warn { font-size: 0.75rem; color: rgba(251, 191, 36, 0.85); margin: 0; flex-shrink: 0; }

.audio-bar { display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; padding: 0.5rem 0.85rem; border: 1px solid rgba(255,255,255,0.15); background: rgba(255,255,255,0.06); border-radius: 10px; font-size: 0.875rem; flex-shrink: 0; }
.audio-status { color: rgba(255,255,255,0.65); }
.btn-stop { background: #d23030; color: #fff; border-color: #d23030; }
.mic-hint { font-size: 0.72rem; color: rgba(255,255,255,0.55); text-align: center; margin: 0; flex-shrink: 0; }
.mic-hint-warn { color: rgba(251, 191, 36, 0.95); }

/* Input bar */
.input-bar {
  display: flex;
  gap: 0.5rem;
  align-items: center;
  flex-shrink: 0;
}
.mic {
  width: 46px; height: 46px; border-radius: 50%;
  border: 1.5px solid rgba(255, 255, 255, 0.7);
  background: rgba(255, 255, 255, 0.1);
  color: #fff;
  font-size: 1.2rem; cursor: pointer; flex-shrink: 0;
  display: inline-flex; align-items: center; justify-content: center;
  transition: background 0.15s, border-color 0.15s;
  touch-action: none;
  -webkit-touch-callout: none;
  -webkit-user-select: none;
  user-select: none;
}
.mic.active {
  background: #d23030;
  border-color: #d23030;
  animation: mic-ring 1s ease-in-out infinite;
}
@keyframes mic-ring {
  0%, 100% { box-shadow: 0 0 0 0 rgba(210, 48, 48, 0.5); }
  50% { box-shadow: 0 0 0 8px rgba(210, 48, 48, 0); }
}
.mic:disabled { opacity: 0.4; cursor: not-allowed; }
.lang-badge { display: inline-flex; align-items: center; gap: 0.2rem; font-size: 0.72rem; font-weight: 600; padding: 0.25rem 0.5rem; border-radius: 8px; border: 1px solid rgba(255,255,255,0.2); background: rgba(255,255,255,0.1); color: rgba(255,255,255,0.85); flex-shrink: 0; white-space: nowrap; }

.text-input {
  flex: 1;
  padding: 0.6rem 0.9rem;
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 10px;
  font-size: 1rem;
  background: rgba(255, 255, 255, 0.1);
  color: #fff;
  backdrop-filter: blur(4px);
}
.text-input::placeholder { color: rgba(255, 255, 255, 0.45); }
.text-input:focus { outline: 2px solid rgba(255, 255, 255, 0.4); outline-offset: 2px; }

.btn {
  padding: 0.55rem 1rem;
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.25);
  background: rgba(255, 255, 255, 0.1);
  color: #fff;
  cursor: pointer;
  font-size: 0.9rem;
  transition: background 0.15s;
}
.btn-primary {
  background: rgba(58, 58, 140, 0.85);
  border-color: rgba(100, 100, 200, 0.5);
}
.btn-primary:hover:not(:disabled) { background: rgba(58, 58, 140, 1); }
.btn:disabled { opacity: 0.4; cursor: not-allowed; }

/* ── Errore camera overlay ── */
.error-overlay {
  position: absolute;
  inset: 0;
  z-index: 20;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1.5rem;
  background: rgba(10, 10, 20, 0.75);
  backdrop-filter: blur(8px);
}
.error-card {
  background: rgba(20, 20, 40, 0.92);
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 16px;
  padding: 1.5rem;
  max-width: 340px;
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  color: #e8e6f5;
}
.error-title { font-weight: 600; font-size: 1rem; margin: 0; }
.error-msg { font-size: 0.85rem; opacity: 0.75; margin: 0; }
.btn-list {
  border-color: rgba(255, 255, 255, 0.2);
  text-align: center;
}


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

.suggestions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
  padding: 0.1rem 0;
}
.suggestion-btn {
  font-size: 0.8rem;
  padding: 0.3rem 0.8rem;
  border-radius: 20px;
  border: 1px solid rgba(255, 255, 255, 0.18);
  background: rgba(255, 255, 255, 0.07);
  color: rgba(255, 255, 255, 0.7);
  cursor: pointer;
  transition: background 0.15s, border-color 0.15s;
  text-align: left;
}
.suggestion-btn:hover {
  background: rgba(255, 255, 255, 0.14);
  border-color: rgba(255, 255, 255, 0.35);
  color: #fff;
}
.system-notice {
  font-size: 0.72rem;
  color: rgba(255, 255, 255, 0.4);
  padding: 0.15rem 0.6rem;
  border-left: 2px solid rgba(255, 255, 255, 0.18);
  font-style: italic;
  margin: 0.1rem 0;
}
</style>
