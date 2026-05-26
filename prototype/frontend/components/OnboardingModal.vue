<script setup lang="ts">
interface Props {
  task: 1 | 2 | 3
}
const props = defineProps<Props>()
const emit = defineEmits<{ done: [] }>()

const step = ref(1)
const checking = ref(true)

const taskInfo = {
  1: { icon: '💬', name: 'Conversazione', desc: 'Parla o scrivi per esplorare la memoria storica degli spazi del Politecnico di Milano.' },
  2: { icon: '📱', name: 'Point & Ask', desc: 'Punta la fotocamera sulla locandina di un evento passato con il QR code, poi chiedi a voce.' },
  3: { icon: '🔍', name: 'Point Artifact', desc: 'Punta la fotocamera sulla targa di uno spazio storico: il sistema lo riconosce e ne racconta la memoria.' },
}

const needsCamera = computed(() => props.task === 2 || props.task === 3)
const totalSteps = computed(() => {
  if (props.task === 3 || props.task === 2) return 3
  return 1
})

onMounted(async () => {
  // Controlla se i permessi sono già stati concessi
  try {
    const micPerm = await navigator.permissions.query({ name: 'microphone' as PermissionName })
    const micOk = micPerm.state === 'granted'

    if (!needsCamera.value) {
      if (micOk) { emit('done'); return }
    } else {
      // task 2 e 3: mic + camera + gps (opzionale)
      const camPerm = await navigator.permissions.query({ name: 'camera' as PermissionName })
      if (micOk && camPerm.state === 'granted') {
        const geoPerm = await navigator.permissions.query({ name: 'geolocation' as PermissionName })
        if (geoPerm.state === 'granted') { emit('done'); return }
        step.value = 3; checking.value = false; return
      }
      if (micOk) step.value = 2
    }
  } catch {
    // Permissions API non supportata - mostra onboarding
  }
  checking.value = false
})

const requestMic = async () => {
  try { window.speechSynthesis.speak(new SpeechSynthesisUtterance('')) } catch {}
  try {
    const s = await navigator.mediaDevices.getUserMedia({ audio: true })
    s.getTracks().forEach(t => t.stop())
  } catch { /* negato, andiamo avanti */ }

  if (totalSteps.value === 1) { emit('done'); return }
  step.value = 2
}

const requestCamera = async () => {
  try {
    const s = await navigator.mediaDevices.getUserMedia({ video: true })
    s.getTracks().forEach(t => t.stop())
  } catch { /* negato */ }
  if (props.task === 3 || props.task === 2) { step.value = 3; return }
  emit('done')
}

const requestGps = async () => {
  navigator.geolocation.getCurrentPosition(() => {}, () => {})
  emit('done')
}
</script>

<template>
  <Teleport to="body">
    <div v-if="!checking" class="onboarding-overlay">
      <div class="onboarding-card">
        <!-- Header -->
        <div class="ob-header">
          <span class="ob-app-name">Campus Echoes</span>
          <span class="ob-step-count" v-if="totalSteps > 1">{{ step }} / {{ totalSteps }}</span>
        </div>

        <!-- Step 1: Microfono -->
        <template v-if="step === 1">
          <div class="ob-icon">🎙</div>
          <h2 class="ob-title">Abilita il microfono</h2>
          <p class="ob-desc">{{ taskInfo[task].desc }}</p>
          <p class="ob-perm-hint">Servirà per ascoltare le tue domande vocali.</p>
          <p class="ob-tip">Dopo aver parlato, fai una pausa breve: il sistema trascrive automaticamente. Puoi anche ripremere il pulsante rosso per fermare.</p>
          <button type="button" class="ob-btn ob-btn-primary" @click="requestMic">
            Abilita microfono
          </button>
        </template>

        <!-- Step 2: Camera -->
        <template v-if="step === 2">
          <div class="ob-icon">{{ task === 2 ? '📷' : '🔍' }}</div>
          <h2 class="ob-title">Abilita la fotocamera</h2>
          <p class="ob-desc">
            {{ task === 2
              ? 'Punta la fotocamera su un QR code per identificare lo spazio e iniziare la conversazione.'
              : 'Punta la fotocamera su una targa per riconoscere lo spazio e ascoltarne i ricordi.' }}
          </p>
          <p class="ob-perm-hint">Servirà per {{ task === 2 ? 'scansionare i QR code' : 'riconoscere le targhe' }}.</p>
          <button type="button" class="ob-btn ob-btn-primary" @click="requestCamera">
            Abilita fotocamera
          </button>
        </template>

        <!-- Step 3: GPS (task 2 e 3) -->
        <template v-if="step === 3 && (task === 2 || task === 3)">
          <div class="ob-icon">📍</div>
          <h2 class="ob-title">Posizione (opzionale)</h2>
          <p class="ob-desc">
            {{ task === 2
              ? 'Campus Echoes usa la tua posizione per mostrare prima gli spazi piu\' vicini quando non riesci a leggere un QR code.'
              : 'Campus Echoes rileva automaticamente se sei in Leonardo o a Bovisa e seleziona la targa piu\' vicina - come se l\'avessi inquadrata.' }}
          </p>
          <p class="ob-perm-hint">Puoi negare: la fotocamera resta il metodo principale.</p>
          <button type="button" class="ob-btn ob-btn-primary" @click="requestGps">Abilita posizione</button>
          <button type="button" class="ob-btn ob-btn-secondary" @click="emit('done')">Salta</button>
        </template>

        <!-- Step dots -->
        <div v-if="totalSteps > 1" class="ob-dots">
          <span v-for="i in totalSteps" :key="i" :class="['ob-dot', { active: i === step, done: i < step }]" />
        </div>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.onboarding-overlay {
  position: fixed;
  inset: 0;
  z-index: 9999;
  background: rgba(8, 8, 20, 0.92);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1.5rem;
}

.onboarding-card {
  background: rgba(20, 20, 42, 0.98);
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 24px;
  padding: 2rem 1.75rem 1.75rem;
  max-width: 360px;
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1rem;
  color: #e8e6f5;
  text-align: center;
}

.ob-header {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: -0.25rem;
}
.ob-app-name {
  font-size: 0.78rem;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: rgba(255, 255, 255, 0.4);
}
.ob-step-count {
  font-size: 0.75rem;
  color: rgba(255, 255, 255, 0.35);
  font-variant-numeric: tabular-nums;
}

.ob-icon {
  font-size: 3.5rem;
  line-height: 1;
  margin: 0.25rem 0;
}
.ob-title {
  font-size: 1.25rem;
  font-weight: 700;
  margin: 0;
  color: #fff;
}
.ob-desc {
  font-size: 0.9rem;
  color: rgba(232, 230, 245, 0.75);
  margin: 0;
  line-height: 1.55;
}
.ob-perm-hint {
  font-size: 0.8rem;
  color: rgba(255, 255, 255, 0.4);
  margin: -0.25rem 0 0;
}
.ob-tip {
  font-size: 0.78rem;
  color: rgba(255, 255, 255, 0.45);
  margin: -0.25rem 0 0;
  line-height: 1.45;
}

.ob-btn {
  width: 100%;
  padding: 0.85rem 1rem;
  border-radius: 14px;
  border: none;
  font-size: 1rem;
  font-weight: 600;
  cursor: pointer;
  transition: opacity 0.15s;
  margin-top: 0.25rem;
}
.ob-btn-primary {
  background: linear-gradient(135deg, #3a3a8c, #5c5ccc);
  color: #fff;
}
.ob-btn-primary:hover { opacity: 0.9; }
.ob-btn-secondary {
  background: transparent;
  border: 1px solid rgba(255, 255, 255, 0.2);
  color: rgba(255, 255, 255, 0.7);
}
.ob-btn-secondary:hover { opacity: 0.8; }

.ob-dots {
  display: flex;
  gap: 0.4rem;
  margin-top: 0.25rem;
}
.ob-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.2);
  transition: background 0.2s;
}
.ob-dot.active { background: #fff; }
.ob-dot.done { background: rgba(255, 255, 255, 0.55); }
</style>
