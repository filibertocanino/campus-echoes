<script setup lang="ts">
definePageMeta({ middleware: 'auth' })

import type { ChatApiResponse } from '~/composables/useChatSession'
const { locale, t } = useLocale()

const config = useRuntimeConfig()
const apiBaseUrl = computed(() => config.public.apiBaseUrl || 'http://localhost:8787')

const { speech, tracker, episodeSpaces, messages, sending, errorMsg, draft, chatEl, scrollToBottom, sendMessage, startHold, endHold, onTextSubmit } = useChatSession(apiBaseUrl)

const onboardingDone = ref(false)
const spatialLabel = computed(() => tracker.fresh.value.spatial?.human_label ?? null)

const sendWelcome = async () => {
  sending.value = true
  try {
    const res = await $fetch<ChatResponse>(`${apiBaseUrl.value}/chat`, {
      method: 'POST',
      body: { user_query: '', query_type: 'welcome', referent: {}, history: [], lang: locale.value },
    })
    if (res.answer) {
      messages.value.push({ role: 'assistant', content: res.answer, citations: res.citations, suggestions: res.suggestions })
      scrollToBottom()
      if (res.tts_text) speech.speak(res.tts_text)
    }
  } catch { /* silenzioso - la chat resta vuota */ }
  finally { sending.value = false }
}

const onOnboardingDone = () => {
  onboardingDone.value = true
  speech.unlockAudio()
  sendWelcome()
}

onMounted(async () => {
  tracker.clear()
  await episodeSpaces.load()
})

onUnmounted(() => { speech.cancelSpeech() })
</script>

<template>
  <div class="task1">
    <OnboardingModal v-if="!onboardingDone" :task="1" @done="onOnboardingDone" />

    <!-- Label task compatta -->
    <div class="task-label">
      <span class="task-tag">T1</span>
      <span class="task-name">{{ t('task1_label') }}</span>
    </div>

    <!-- Area chat: si espande, fa scroll interno -->
    <div ref="chatEl" class="chat" aria-live="polite">
      <p v-if="messages.length === 0 && !sending" class="hint">
        {{ t('hint_press_mic') }}<br>
        <em>{{ t('hint_example_query') }}</em>
      </p>
      <div v-if="sending && messages.length === 0" class="thinking-row">
        <span class="thinking-dot" /><span class="thinking-dot" /><span class="thinking-dot" />
      </div>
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
              @click="sendMessage(s)"
            >{{ s }}</button>
          </div>
        </template>
      </template>
      <div v-if="sending && messages.length > 0" class="thinking-row">
        <span class="thinking-dot" /><span class="thinking-dot" /><span class="thinking-dot" />
      </div>
    </div>

    <!-- Pannello inferiore: status + input -->
    <div class="bottom-stack">
      <div v-if="speech.isSpeaking.value" class="audio-bar">
        <span class="audio-status" aria-hidden="true">{{ t('audio_playing') }}</span>
        <button
          type="button"
          class="btn btn-stop"
          :aria-label="t('stop_audio_label')"
          @click="speech.cancelSpeech"
        >
          {{ t('stop_audio_btn') }}
        </button>
      </div>

      <div v-if="tracker.fresh.value.spatial || tracker.fresh.value.temporal" class="referent-chips">
        <button v-if="tracker.fresh.value.spatial" type="button" class="chip" @click="tracker.clear('spatial')" :aria-label="t('remove_space_filter', { label: spatialLabel ?? '' })">
          📍 {{ spatialLabel }} <span class="chip-x">✕</span>
        </button>
        <button v-if="tracker.fresh.value.temporal" type="button" class="chip" @click="tracker.clear('temporal')" :aria-label="t('remove_period_filter')">
          🕐 {{ tracker.fresh.value.temporal.year_from }}-{{ tracker.fresh.value.temporal.year_to }} <span class="chip-x">✕</span>
        </button>
      </div>

      <div v-if="errorMsg" class="error">{{ errorMsg }}</div>

      <form class="input-bar" @submit="onTextSubmit">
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
      <p v-if="speech.isListening.value" class="mic-hint">{{ t('press_again_to_stop') }}</p>
      <p v-if="speech.notHeard.value" class="mic-hint mic-hint-warn">{{ t('asr_not_heard') }}</p>

      <p v-if="!speech.supported.value.asr" class="footer-note">{{ t('asr_unavailable') }}</p>
      <p v-if="!speech.supported.value.tts" class="footer-note footer-note-warn">{{ t('tts_unavailable') }}</p>
    </div>
  </div>
</template>

<style scoped>
.task1 {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  max-width: 720px;
  width: 100%;
  margin: 0 auto;
}

.task-label {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  flex-shrink: 0;
}
.task-tag {
  font-family: ui-monospace, 'SF Mono', Menlo, monospace;
  font-size: 0.7rem;
  font-weight: 600;
  padding: 0.2rem 0.5rem;
  border: 1px solid var(--color-border-strong);
  border-radius: 4px;
  color: var(--color-text-muted);
  background: var(--color-surface-2);
}
.task-name {
  font-size: 0.95rem;
  color: var(--color-text-muted);
  font-style: italic;
}

/* Chat - si espande e fa scroll interno */
.chat {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  padding: 1rem;
  border: 1px solid var(--color-border);
  border-radius: 14px;
  background: var(--color-surface);
  scroll-behavior: smooth;
}
.hint {
  color: var(--color-text-muted);
  margin: auto 0;
  font-size: 0.9rem;
  line-height: 1.5;
}

.thinking-row {
  display: flex;
  gap: 5px;
  padding: 0.5rem 0;
  align-items: center;
}
.thinking-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--color-text-muted);
  animation: pulse 1.2s ease-in-out infinite;
}
.thinking-dot:nth-child(2) { animation-delay: 0.2s; }
.thinking-dot:nth-child(3) { animation-delay: 0.4s; }
@keyframes pulse {
  0%, 80%, 100% { opacity: 0.3; transform: scale(0.8); }
  40% { opacity: 1; transform: scale(1); }
}

/* Pannello inferiore fisso */
.bottom-stack {
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.audio-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  padding: 0.5rem 0.85rem;
  border: 1px solid var(--color-border);
  background: var(--color-surface-2);
  border-radius: 10px;
  font-size: 0.875rem;
}
.audio-status { color: var(--color-text-muted); }


.error {
  padding: 0.55rem 0.9rem;
  background: #fde2e2;
  border: 1px solid #f5a5a5;
  border-radius: 8px;
  color: #7c2d2d;
  font-size: 0.875rem;
}

.input-bar {
  display: flex;
  gap: 0.5rem;
  align-items: center;
}
.mic {
  width: 46px; height: 46px; border-radius: 50%;
  border: 1px solid var(--color-text); background: var(--color-surface);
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
  color: #fff;
  border-color: #d23030;
  animation: mic-ring 1s ease-in-out infinite;
}
@keyframes mic-ring {
  0%, 100% { box-shadow: 0 0 0 0 rgba(210, 48, 48, 0.45); }
  50% { box-shadow: 0 0 0 8px rgba(210, 48, 48, 0); }
}
.mic:disabled { opacity: 0.5; cursor: not-allowed; }
.lang-badge { display: inline-flex; align-items: center; gap: 0.2rem; font-size: 0.72rem; font-weight: 600; padding: 0.25rem 0.5rem; border-radius: 8px; border: 1px solid var(--color-border-strong); background: var(--color-surface-2); color: var(--color-text-muted); flex-shrink: 0; white-space: nowrap; }

.text-input {
  flex: 1;
  padding: 0.6rem 0.9rem;
  border: 1px solid var(--color-border);
  border-radius: 10px;
  font-size: 1rem;
  background: var(--color-surface);
  color: var(--color-text);
}
.text-input:focus { outline: 2px solid var(--color-focus); outline-offset: 2px; }

.btn {
  padding: 0.55rem 1rem;
  border-radius: 8px;
  border: 1px solid var(--color-border);
  background: var(--color-surface);
  color: var(--color-text);
  cursor: pointer;
  font-size: 0.9rem;
  transition: background 0.15s;
}
.btn-primary {
  background: var(--color-text);
  color: var(--color-bg);
  border-color: var(--color-text);
}
.btn-primary:hover:not(:disabled) { opacity: 0.85; }
.btn-stop { background: #d23030; color: #fff; border-color: #d23030; }
.mic-hint { font-size: 0.72rem; color: var(--color-text-muted); text-align: center; margin: 0; }
.mic-hint-warn { color: #b45309; }
.btn:disabled { opacity: 0.5; cursor: not-allowed; }

.footer-note { font-size: 0.78rem; color: var(--color-text-faint); margin: 0; }
.footer-note-warn { color: #b45309; }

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
  padding: 0.25rem 0.65rem;
  border-radius: 20px;
  border: 1px solid var(--color-border-strong);
  background: var(--color-surface-2);
  color: var(--color-text-muted);
  cursor: pointer;
  transition: background 0.15s, border-color 0.15s;
  line-height: 1.4;
}
.chip:hover { background: var(--color-surface-3, #e8e8f0); border-color: var(--color-text-faint); }
.chip-x { opacity: 0.5; font-size: 0.65rem; }

.suggestions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
  padding: 0 0.25rem 0.25rem;
}
.suggestion-btn {
  font-size: 0.82rem;
  padding: 0.35rem 0.85rem;
  border-radius: 20px;
  border: 1px solid var(--color-border-strong);
  background: var(--color-surface);
  color: var(--color-text-muted);
  cursor: pointer;
  transition: background 0.15s, border-color 0.15s, color 0.15s;
  text-align: left;
}
.suggestion-btn:hover {
  background: var(--color-surface-2);
  border-color: var(--color-text);
  color: var(--color-text);
}
.system-notice {
  font-size: 0.72rem;
  color: var(--color-text-muted);
  padding: 0.15rem 0.6rem;
  border-left: 2px solid var(--color-border);
  font-style: italic;
  margin: 0.1rem 0;
}
</style>
