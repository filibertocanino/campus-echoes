<script setup lang="ts">
definePageMeta({ layout: false })

useHead({
  title: 'Campus Echoes · Politecnico di Milano',
  meta: [
    { name: 'description', content: 'Un\'esperienza multimodale per esplorare la memoria storica degli spazi del Politecnico di Milano.' }
  ]
})

const BETA_GUIDE_URL = 'https://campus-echoes.filibertocanino.it/beta-guide.html'
const LOCANDINE_URL  = 'https://campus-echoes.filibertocanino.it/locandine.pdf'
const TARGHE_URL     = 'https://campus-echoes.filibertocanino.it/targhe.pdf'

const config = useRuntimeConfig()

const email = ref('')
const formState = ref<'idle' | 'loading' | 'sent' | 'error'>('idle')
const devLink = ref<string | null>(null)
const errorMsg = ref('')

async function goToApp() {
  try {
    const session = localStorage.getItem('mita_session')
    if (session) {
      const data = await $fetch<{ ok: boolean }>(`${config.public.apiBaseUrl}/auth/check?session=${session}`)
      if (data.ok) { await navigateTo('/app'); return }
    }
  } catch {}
  document.getElementById('accesso')?.scrollIntoView({ behavior: 'smooth' })
}

async function requestAccess() {
  if (!email.value || formState.value === 'loading') return
  formState.value = 'loading'
  errorMsg.value = ''
  devLink.value = null

  const baseUrl = config.public.apiBaseUrl
  if (!baseUrl) {
    formState.value = 'error'
    errorMsg.value = 'Servizio non disponibile. Riprova tra qualche secondo.'
    return
  }

  try {
    const data = await $fetch<{ ok: boolean; dev_link?: string; error?: string }>(
      `${baseUrl}/auth/request`,
      { method: 'POST', body: { email: email.value } }
    )
    if (data.ok) {
      formState.value = 'sent'
      if (data.dev_link) devLink.value = data.dev_link
    } else {
      throw new Error(data.error ?? 'unknown')
    }
  } catch (err: unknown) {
    formState.value = 'error'
    const e = err as { data?: { error?: string } }
    const code = e.data?.error
    errorMsg.value = code === 'invalid_email'
      ? 'Inserisci un indirizzo email valido.'
      : code === 'mail_failed'
      ? 'Invio non riuscito. Riprova tra qualche secondo.'
      : 'Qualcosa è andato storto. Riprova.'
  }
}
</script>

<template>
  <div class="landing">
    <!-- Top bar -->
    <header class="topbar">
      <span class="topbar-brand">
        <span class="topbar-dot" aria-hidden="true"></span>
        Campus Echoes
      </span>
      <button type="button" class="topbar-btn" @click="goToApp">Accedi</button>
    </header>

    <main class="content">

      <!-- Hero -->
      <section class="hero">
        <div class="eyebrow">
          <span>Politecnico di Milano · a.y. 2025-26 · prototipo MITA</span>
        </div>
        <h1 class="hero-title">
          La memoria del campus,<br>
          <em>resa interrogabile.</em>
        </h1>
        <p class="hero-lead">
          14 episodi reali dagli archivi di politamtam.polimi.it: concerti, proteste, inaugurazioni. Ogni risposta ha una fonte verificabile. Nessuna invenzione.
        </p>
      </section>

      <!-- Quote highlight -->
      <div class="pull-quote" aria-hidden="true">
        <span class="pull-quote-mark">"</span>
        <blockquote>cosa è successo qui negli anni delle proteste?</blockquote>
      </div>

      <!-- Section: Tre modi -->
      <section class="section">
        <h2 class="section-title">Tre modi di usarlo</h2>
        <ol class="modes-list">
          <li class="mode-item">
            <div class="mode-tag">T1</div>
            <div class="mode-body">
              <strong>Esplora da lontano</strong>
              <p>Parla o scrivi. Il sistema recupera gli episodi pertinenti e li racconta a voce.</p>
            </div>
          </li>
          <li class="mode-item">
            <div class="mode-tag">T2</div>
            <div class="mode-body">
              <strong>Punta uno spazio</strong>
              <p>Scansiona il QR code vicino a un evento, poi fai domande vocali.</p>
            </div>
          </li>
          <li class="mode-item">
            <div class="mode-tag">T3</div>
            <div class="mode-body">
              <strong>Punta un artefatto</strong>
              <p>Inquadra una targa: Aula De Donato, Campus Leonardo o Campus Bovisa.</p>
            </div>
          </li>
        </ol>
      </section>

      <!-- CTA -->
      <section class="cta-section" id="accesso" aria-labelledby="cta-heading">
        <div class="cta-card">
          <h2 class="cta-title" id="cta-heading">Accedi al prototipo</h2>
          <p class="cta-desc">
            Inserisci la tua email per ricevere un link di accesso. Valido 24 ore.
          </p>

          <form v-if="formState !== 'sent'" class="cta-form" @submit.prevent="requestAccess" novalidate>
            <div class="input-row">
              <input
                id="email-input"
                v-model="email"
                type="email"
                name="email"
                placeholder="nome@esempio.it"
                autocomplete="email"
                required
                :disabled="formState === 'loading'"
                class="email-input"
                aria-label="Indirizzo email"
              />
              <button type="submit" class="submit-btn" :disabled="formState === 'loading'">
                <span v-if="formState === 'loading'" class="btn-spinner" aria-hidden="true"></span>
                <span v-else>Richiedi accesso</span>
              </button>
            </div>
            <p v-if="formState === 'error'" class="form-error" role="alert">{{ errorMsg }}</p>
            <div class="pdf-links">
              <a :href="BETA_GUIDE_URL" target="_blank" rel="noopener" class="guide-link">Guida beta tester →</a>
              <a :href="LOCANDINE_URL"  target="_blank" rel="noopener" class="guide-link guide-link-sec">Locandine QR (T2) →</a>
              <a :href="TARGHE_URL"     target="_blank" rel="noopener" class="guide-link guide-link-sec">Targhe AR (T3) →</a>
            </div>
          </form>

          <div v-else class="sent-state">
            <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
              <path d="M20 6L9 17l-5-5" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
            <div>
              <p class="sent-title">Controlla la tua posta.</p>
              <p class="sent-desc">Abbiamo inviato un link di accesso. È valido per le prossime 24 ore.</p>
            </div>
            <!-- dev mode: mostra link direttamente -->
            <a v-if="devLink" :href="devLink" class="dev-link">[dev] Apri link →</a>
            <div class="pdf-links">
              <a :href="BETA_GUIDE_URL" target="_blank" rel="noopener" class="guide-link">Guida beta tester →</a>
              <a :href="LOCANDINE_URL"  target="_blank" rel="noopener" class="guide-link guide-link-sec">Locandine QR (T2) →</a>
              <a :href="TARGHE_URL"     target="_blank" rel="noopener" class="guide-link guide-link-sec">Targhe AR (T3) →</a>
            </div>
          </div>
        </div>
      </section>

    </main>

    <footer class="landing-footer">
      <p>Campus Echoes · Politecnico di Milano · a.y. 2025-26 · Filiberto Canino</p>
    </footer>
  </div>
</template>

<style scoped>
/* ─── Reset & base ─────────────────────────────────────────── */
*, *::before, *::after { box-sizing: border-box; }

.landing {
  min-height: 100dvh;
  display: flex;
  flex-direction: column;
  background: var(--color-bg, #f6f4ee);
  color: var(--color-text, #1a1a2e);
  font-family: 'Inter', system-ui, sans-serif;
  -webkit-font-smoothing: antialiased;
}

/* ─── Topbar ────────────────────────────────────────────────── */
.topbar {
  position: sticky;
  top: 0;
  z-index: 20;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.875rem 1.5rem;
  background: color-mix(in srgb, var(--color-bg, #f6f4ee) 88%, transparent);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border-bottom: 1px solid var(--color-divider, #e8e5dc);
}
.topbar-brand {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.875rem;
  font-weight: 600;
  letter-spacing: -0.01em;
  color: var(--color-text, #1a1a2e);
}
.topbar-dot {
  width: 7px; height: 7px;
  border-radius: 50%;
  background: var(--color-accent, #3a3a8c);
}
.topbar-btn {
  padding: 0.4rem 0.85rem;
  border-radius: 6px;
  background: var(--color-accent, #3a3a8c);
  color: #fff;
  font-size: 0.8125rem;
  font-weight: 600;
  border: none;
  cursor: pointer;
}
.topbar-btn:hover { opacity: 0.88; }

/* ─── Content ───────────────────────────────────────────────── */
.content {
  flex: 1;
  width: 100%;
  max-width: 720px;
  margin: 0 auto;
  padding: 3rem 1.5rem 4rem;
  display: flex;
  flex-direction: column;
  gap: 3.5rem;
}

/* ─── Hero ──────────────────────────────────────────────────── */
.eyebrow {
  display: inline-flex;
  align-items: center;
  padding: 0.3rem 0.75rem;
  border: 1px solid var(--color-border, #d8d4c8);
  border-radius: 999px;
  font-size: 0.7rem;
  letter-spacing: 0.07em;
  text-transform: uppercase;
  color: var(--color-text-muted, #5a5a7a);
  font-weight: 500;
  margin-bottom: 1.5rem;
}
.hero-title {
  font-size: clamp(2rem, 5vw + 0.5rem, 3.25rem);
  font-weight: 700;
  line-height: 1.06;
  letter-spacing: -0.025em;
  margin: 0 0 1.25rem;
  text-wrap: balance;
}
.hero-title em {
  font-style: italic;
  font-weight: 500;
  color: var(--color-accent, #3a3a8c);
  font-family: 'Spectral', 'Iowan Old Style', Georgia, serif;
}
.hero-lead {
  font-size: 1.0625rem;
  line-height: 1.65;
  color: var(--color-text-muted, #5a5a7a);
  margin: 0;
  max-width: 58ch;
  text-wrap: pretty;
}
.hero-lead strong { color: var(--color-text, #1a1a2e); font-weight: 600; }

/* ─── Pull quote ────────────────────────────────────────────── */
.pull-quote {
  display: flex;
  align-items: flex-start;
  gap: 0.625rem;
  padding: 1.25rem 1.5rem;
  border-left: 3px solid var(--color-accent, #3a3a8c);
  background: color-mix(in srgb, var(--color-accent, #3a3a8c) 5%, transparent);
  border-radius: 0 10px 10px 0;
}
.pull-quote-mark {
  font-family: 'Spectral', Georgia, serif;
  font-size: 2.5rem;
  line-height: 0.8;
  color: var(--color-accent, #3a3a8c);
  opacity: 0.4;
  flex-shrink: 0;
}
.pull-quote blockquote {
  margin: 0;
  font-family: 'Spectral', 'Iowan Old Style', Georgia, serif;
  font-style: italic;
  font-size: 1.125rem;
  line-height: 1.5;
  color: var(--color-text, #1a1a2e);
}

/* ─── Sections ──────────────────────────────────────────────── */
.section { display: flex; flex-direction: column; gap: 0.875rem; }
.section-title {
  font-size: 1.125rem;
  font-weight: 600;
  letter-spacing: -0.01em;
  margin: 0;
  color: var(--color-text, #1a1a2e);
}
.section p {
  margin: 0;
  font-size: 0.9375rem;
  line-height: 1.7;
  color: var(--color-text-muted, #5a5a7a);
  text-wrap: pretty;
}
.section p strong { color: var(--color-text, #1a1a2e); font-weight: 600; }
.section p em { font-style: italic; }
.section-note {
  font-size: 0.875rem !important;
  color: var(--color-text-faint, #8888aa) !important;
  font-style: italic;
  padding-left: 0.75rem;
  border-left: 2px solid var(--color-divider, #e8e5dc);
}

/* ─── Modes list ────────────────────────────────────────────── */
.modes-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 1rem;
}
.mode-item {
  display: flex;
  align-items: flex-start;
  gap: 1rem;
  padding: 1rem 1.25rem;
  background: var(--color-surface, #fff);
  border: 1px solid var(--color-border, #d8d4c8);
  border-radius: 10px;
}
.mode-tag {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px; height: 32px;
  font-family: ui-monospace, monospace;
  font-size: 0.7rem;
  font-weight: 700;
  letter-spacing: 0.06em;
  color: var(--color-accent, #3a3a8c);
  background: color-mix(in srgb, var(--color-accent, #3a3a8c) 10%, transparent);
  border-radius: 6px;
}
.mode-body { flex: 1; min-width: 0; }
.mode-body strong {
  display: block;
  font-size: 0.9375rem;
  font-weight: 600;
  color: var(--color-text, #1a1a2e);
  margin-bottom: 0.25rem;
}
.mode-body p {
  margin: 0;
  font-size: 0.875rem;
  line-height: 1.55;
  color: var(--color-text-muted, #5a5a7a);
}

.pdf-links {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.15rem 1rem;
  margin-top: 0.75rem;
}
.guide-link {
  font-size: 0.8125rem;
  color: var(--color-text-muted, #5a5a7a);
  text-decoration: underline dotted;
  white-space: nowrap;
}
.guide-link-sec {
  font-size: 0.775rem;
  opacity: 0.8;
}

/* ─── CTA ───────────────────────────────────────────────────── */
.cta-section { display: flex; justify-content: center; }
.cta-card {
  width: 100%;
  padding: 2rem 1.75rem;
  background: var(--color-surface, #fff);
  border: 1px solid var(--color-border, #d8d4c8);
  border-radius: 16px;
  box-shadow: 0 2px 20px rgba(26, 26, 46, 0.06);
}
.cta-title {
  font-size: 1.25rem;
  font-weight: 700;
  letter-spacing: -0.015em;
  margin: 0 0 0.5rem;
  color: var(--color-text, #1a1a2e);
}
.cta-desc {
  font-size: 0.9375rem;
  color: var(--color-text-muted, #5a5a7a);
  margin: 0 0 1.5rem;
  line-height: 1.55;
}
.cta-form { display: flex; flex-direction: column; gap: 0.75rem; }
.input-row {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
}
.email-input {
  flex: 1;
  min-width: 200px;
  padding: 0.6875rem 0.875rem;
  font-size: 0.9375rem;
  font-family: inherit;
  color: var(--color-text, #1a1a2e);
  background: var(--color-bg, #f6f4ee);
  border: 1.5px solid var(--color-border, #d8d4c8);
  border-radius: 8px;
  outline: none;
  transition: border-color 150ms ease;
}
.email-input:focus {
  border-color: var(--color-accent, #3a3a8c);
  background: var(--color-surface, #fff);
}
.email-input:disabled { opacity: 0.5; cursor: not-allowed; }
.submit-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.375rem;
  padding: 0.6875rem 1.375rem;
  font-size: 0.9rem;
  font-weight: 600;
  font-family: inherit;
  color: #fff;
  background: var(--color-accent, #3a3a8c);
  border: none;
  border-radius: 8px;
  cursor: pointer;
  transition: background 150ms ease, opacity 150ms ease;
  white-space: nowrap;
}
.submit-btn:hover:not(:disabled) {
  background: color-mix(in srgb, var(--color-accent, #3a3a8c) 85%, #000);
}
.submit-btn:disabled { opacity: 0.6; cursor: not-allowed; }
.btn-spinner {
  width: 16px; height: 16px;
  border: 2px solid rgba(255,255,255,0.4);
  border-top-color: #fff;
  border-radius: 50%;
  animation: spin 0.7s linear infinite;
}
@keyframes spin { to { transform: rotate(360deg); } }
.form-error {
  font-size: 0.875rem;
  color: #b33a2e;
  margin: 0;
}

/* Sent state */
.sent-state {
  display: flex;
  align-items: flex-start;
  gap: 1rem;
  color: var(--color-text, #1a1a2e);
}
.sent-state svg { flex-shrink: 0; margin-top: 2px; color: #2a7a4a; }
.sent-title { font-size: 1rem; font-weight: 600; margin: 0 0 0.25rem; }
.sent-desc { font-size: 0.875rem; color: var(--color-text-muted, #5a5a7a); margin: 0; }
.dev-link {
  display: inline-block;
  margin-top: 0.75rem;
  font-size: 0.8rem;
  font-family: ui-monospace, monospace;
  color: var(--color-accent, #3a3a8c);
  text-decoration: underline;
  word-break: break-all;
}

/* ─── Footer ────────────────────────────────────────────────── */
.landing-footer {
  text-align: center;
  padding: 1.5rem;
  font-size: 0.75rem;
  color: var(--color-text-faint, #8888aa);
  border-top: 1px solid var(--color-divider, #e8e5dc);
}
.landing-footer p { margin: 0; }

@media (min-width: 640px) {
  .content { padding: 4rem 2rem 5rem; }
  .input-row { flex-wrap: nowrap; }
}
</style>
