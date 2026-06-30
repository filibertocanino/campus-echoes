// Web Speech API wrapper (locale-aware ASR + TTS via speechSynthesis nativo).
// Nessuna chiamata di rete per TTS - solo browser speechSynthesis.

import { ref, readonly } from 'vue'
import { useLocale } from '~/composables/useLocale'

interface SpeechRecognitionResult {
  transcript: string
  confidence: number
  isFinal: boolean
}

type AnySpeechRecognition = {
  lang: string
  continuous: boolean
  interimResults: boolean
  maxAlternatives: number
  start: () => void
  stop: () => void
  abort: () => void
  onresult: ((ev: { resultIndex: number, results: ArrayLike<ArrayLike<{ transcript: string, confidence: number }> & { isFinal: boolean }> }) => void) | null
  onerror: ((ev: { error: string }) => void) | null
  onend: (() => void) | null
}

// C2 - preferenza TTS globale (condivisa header <-> composable), persistita su localStorage.
const ttsEnabled = ref(true)
if (typeof window !== 'undefined' && localStorage.getItem('mita_tts_enabled') === '0') {
  ttsEnabled.value = false
}
export function useTtsEnabled() {
  const toggleTts = () => {
    ttsEnabled.value = !ttsEnabled.value
    if (typeof window !== 'undefined') {
      localStorage.setItem('mita_tts_enabled', ttsEnabled.value ? '1' : '0')
      if (!ttsEnabled.value && window.speechSynthesis) window.speechSynthesis.cancel()
    }
  }
  return { ttsEnabled: readonly(ttsEnabled), toggleTts }
}

export function useSpeech() {
  const { locale } = useLocale()
  const supported = ref({ asr: false, tts: false })
  const isListening = ref(false)
  const isSpeaking = ref(false)
  const lastResult = ref<SpeechRecognitionResult | null>(null)
  const error = ref<string | null>(null)
  const notHeard = ref(false)
  let notHeardTimer: ReturnType<typeof setTimeout> | null = null

  let recognition: AnySpeechRecognition | null = null

  if (typeof window !== 'undefined') {
    const SR = (window as unknown as { SpeechRecognition?: new () => AnySpeechRecognition, webkitSpeechRecognition?: new () => AnySpeechRecognition }).SpeechRecognition
      ?? (window as unknown as { webkitSpeechRecognition?: new () => AnySpeechRecognition }).webkitSpeechRecognition
    supported.value.asr = !!SR
    // iOS Chrome (WKWebView) non espone speechSynthesis
    supported.value.tts = !!window.speechSynthesis
    if (SR) {
      recognition = new SR()
      recognition.lang = locale.value === 'it' ? 'it-IT' : 'en-US'
      recognition.continuous = false
      recognition.interimResults = false
      recognition.maxAlternatives = 1
    }
  }

  const startListening = () => new Promise<SpeechRecognitionResult>((resolve, reject) => {
    if (!recognition) { reject(new Error('asr_unsupported')); return }
    recognition.lang = locale.value === 'it' ? 'it-IT' : 'en-US'
    cancelSpeech()
    // Sblocca speechSynthesis nella gesture del mic - necessario su iOS Safari
    unlockAudio()
    let settled = false
    error.value = null
    notHeard.value = false
    isListening.value = true
    recognition.onresult = (ev) => {
      const last = ev.results[ev.results.length - 1]
      const alt = last[0]
      settled = true
      const result: SpeechRecognitionResult = {
        transcript: alt.transcript.trim(),
        confidence: alt.confidence ?? 1,
        isFinal: !!last.isFinal,
      }
      lastResult.value = result
      resolve(result)
    }
    recognition.onerror = (ev) => {
      // 'aborted' = recognition fermato da stopListening() (hold rilasciato prima del risultato)
      // 'no-speech' = microfono aperto ma nessun suono: entrambi sono condizioni normali hold-to-talk.
      // Lasciamo che onend gestisca la chiusura con 'asr_stopped' (gia' ignorato nei task).
      if (ev.error === 'aborted' || ev.error === 'no-speech') return
      settled = true
      isListening.value = false
      error.value = ev.error
      reject(new Error(ev.error))
    }
    recognition.onend = () => {
      isListening.value = false
      if (!settled) { settled = true; reject(new Error('asr_stopped')) }
    }
    try { recognition.start() }
    catch (e) { settled = true; isListening.value = false; reject(e) }
  })

  const stopListening = () => {
    recognition?.stop()
    isListening.value = false
  }

  // Feedback transitorio "non ho sentito" quando l'ASR non capta nulla (F1).
  // Si auto-azzera dopo 2s: non intrusivo, nessuna chiamata al backend.
  const flashNotHeard = () => {
    if (notHeardTimer) clearTimeout(notHeardTimer)
    notHeard.value = true
    notHeardTimer = setTimeout(() => { notHeard.value = false }, 2000)
  }

  // B3 - Web Speech API e' vincolato dal corso (nessuna libreria esterna): la qualita' della
  // voce dipende dall'engine browser/dispositivo. Mitighiamo con (1) selezione della voce migliore
  // disponibile per la lingua, (2) rate leggermente sotto 1 per chiarezza su frasi lunghe.
  // Le voci Enhanced/Premium/Neural dipendono dal dispositivo: se assenti si usa la default.
  const ttsConfig = { rate: 0.9, pitch: 1.0 }

  const pickBestVoice = (langCode: string): SpeechSynthesisVoice | null => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return null
    const voices = window.speechSynthesis.getVoices()
    if (!voices.length) return null
    const lc = langCode.toLowerCase()
    const prefix = lc.split('-')[0]
    const sameLang = voices.filter(v => (v.lang ?? '').toLowerCase().startsWith(prefix))
    if (!sameLang.length) return null
    const exact = sameLang.filter(v => (v.lang ?? '').toLowerCase() === lc)
    const pool = exact.length ? exact : sameLang
    const PREMIUM = /enhanced|premium|neural|natural|siri/i
    return pool.find(v => PREMIUM.test(v.name ?? ''))
      ?? pool.find(v => v.default)
      ?? pool[0]
  }

  const speakWithBrowser = (text: string, opts: { rate?: number, pitch?: number }) => {
    if (typeof window === 'undefined') return
    if (!window.speechSynthesis) {
      // iOS Chrome (WKWebView): speechSynthesis non disponibile - solo feedback visivo
      isSpeaking.value = true
      setTimeout(() => { isSpeaking.value = false }, 3000)
      return
    }
    window.speechSynthesis.cancel()
    const utter = new SpeechSynthesisUtterance(text)
    utter.lang = locale.value === 'it' ? 'it-IT' : 'en-US'
    utter.rate = opts.rate ?? ttsConfig.rate
    utter.pitch = opts.pitch ?? ttsConfig.pitch
    isSpeaking.value = true
    utter.onend = () => { isSpeaking.value = false }
    utter.onerror = () => { isSpeaking.value = false }
    const speakNow = () => {
      const voice = pickBestVoice(utter.lang)
      if (voice) utter.voice = voice
      window.speechSynthesis.speak(utter)
    }
    const voices = window.speechSynthesis.getVoices()
    if (voices.length > 0) {
      speakNow()
    }
    else {
      // Chrome carica le voci in modo asincrono al primo accesso
      window.speechSynthesis.onvoiceschanged = () => {
        window.speechSynthesis.onvoiceschanged = null
        speakNow()
      }
    }
  }

  const speak = async (text: string, opts: { rate?: number, pitch?: number } = {}) => {
    if (typeof window === 'undefined') return
    cancelSpeech()
    if (!ttsEnabled.value) return
    if (!text.trim()) return
    speakWithBrowser(text, opts)
  }

  const cancelSpeech = () => {
    if (typeof window !== 'undefined' && window.speechSynthesis) window.speechSynthesis.cancel()
    isSpeaking.value = false
  }

  // Feedback sonoro hold-to-talk via Web Audio API (non richiede TTS)
  const playTone = (freq: number, durationMs: number = 120) => {
    if (typeof window === 'undefined') return
    const ACtx = (window as any).AudioContext ?? (window as any).webkitAudioContext
    if (!ACtx) return
    try {
      const ctx = new ACtx() as AudioContext
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.frequency.value = freq
      gain.gain.setValueAtTime(0.22, ctx.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + durationMs / 1000)
      osc.start(ctx.currentTime)
      osc.stop(ctx.currentTime + durationMs / 1000)
      setTimeout(() => ctx.close().catch(() => {}), durationMs + 150)
    } catch { /* audio API non disponibile */ }
  }

  // iOS Safari richiede che il primo speak() avvenga nel gesture stack (tap/click).
  // Chiamare in ogni handler prima di qualsiasi await per "prenotare" la sessione TTS.
  const unlockAudio = () => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return
    const u = new SpeechSynthesisUtterance('')
    window.speechSynthesis.speak(u)
    window.speechSynthesis.cancel()
  }

  return {
    supported: readonly(supported),
    isListening: readonly(isListening),
    isSpeaking: readonly(isSpeaking),
    lastResult: readonly(lastResult),
    error: readonly(error),
    notHeard: readonly(notHeard),
    unlockAudio,
    startListening,
    stopListening,
    flashNotHeard,
    speak,
    cancelSpeech,
    playTone,
  }
}
