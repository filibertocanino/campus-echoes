<script setup lang="ts">
definePageMeta({ layout: false })
const { locale, setLocale, t } = useLocale()

useHead({
  title: 'Campus Echoes · Politecnico di Milano',
  meta: [
    { name: 'description', content: 'A multimodal experience to explore the historical memory of Politecnico di Milano spaces.' }
  ]
})

const LOCANDINE_URL = 'https://campus-echoes.filibertocanino.it/locandine.pdf'
const TARGHE_URL    = 'https://campus-echoes.filibertocanino.it/targhe.pdf'

const config = useRuntimeConfig()

const email = ref('')
const formState = ref<'idle' | 'loading' | 'sent' | 'error'>('idle')
const devLink = ref<string | null>(null)
const errorMsg = ref('')

const showLangDialog = ref(false)
const detectedLang = ref<'en' | 'it'>('en')

const dialogTitle = computed(() =>
  detectedLang.value === 'it' ? "Il tuo browser e' in italiano" : 'Your browser is in English'
)
const dialogBody = computed(() =>
  detectedLang.value === 'it' ? "Vuoi continuare in italiano o preferisci l'inglese?" : 'Do you want to continue in English or switch to Italian?'
)
const dialogPrimaryBtn = computed(() =>
  detectedLang.value === 'it' ? 'Continua in italiano' : 'Continue in English'
)
const dialogSecondaryBtn = computed(() =>
  detectedLang.value === 'it' ? 'Switch to English' : "Passa all'italiano"
)

onMounted(() => {
  if (!localStorage.getItem('mita_locale')) {
    detectedLang.value = navigator.language.startsWith('it') ? 'it' : 'en'
    showLangDialog.value = true
  }
})

function chooseLang(lang: 'en' | 'it') {
  setLocale(lang)
  showLangDialog.value = false
}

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
    errorMsg.value = t('error_service_unavailable')
    return
  }

  try {
    const data = await $fetch<{ ok: boolean; dev_link?: string; error?: string }>(
      `${baseUrl}/auth/request`,
      { method: 'POST', body: { email: email.value, lang: locale.value } }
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
      ? t('error_invalid_email')
      : code === 'mail_failed'
      ? t('error_mail_failed')
      : t('error_generic')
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
      <div class="topbar-actions">
        <button
          type="button"
          class="topbar-lang"
          :aria-label="locale === 'it' ? t('locale_toggle_to_en_label') : t('locale_toggle_to_it_label')"
          @click="setLocale(locale === 'it' ? 'en' : 'it')">
          {{ locale === 'it' ? t('locale_toggle_to_en') : t('locale_toggle_to_it') }}
        </button>
        <button type="button" class="topbar-btn" @click="goToApp">{{ t('sign_in') }}</button>
      </div>
    </header>

    <main class="content">

      <!-- Hero -->
      <section class="hero">
        <div class="eyebrow">
          <span>{{ t('eyebrow') }}</span>
        </div>
        <h1 class="hero-title">
          {{ t('hero_title_1') }}<br>
          <em>{{ t('hero_title_2') }}</em>
        </h1>
        <p class="hero-lead">{{ t('hero_lead') }}</p>
      </section>

      <!-- Pull quote -->
      <div class="pull-quote" aria-hidden="true">
        <span class="pull-quote-mark">"</span>
        <blockquote>{{ t('pull_quote') }}</blockquote>
      </div>

      <!-- Come provarlo -->
      <section class="section">
        <h2 class="section-title">{{ t('how_title') }}</h2>
        <ol class="steps-list">
          <li class="step-item">
            <div class="step-num" aria-hidden="true">1</div>
            <div class="step-body">
              <strong>{{ t('step1_title') }}</strong>
              <p>{{ t('step1_desc') }}</p>
            </div>
          </li>
          <li class="step-item">
            <div class="step-num" aria-hidden="true">2</div>
            <div class="step-body">
              <strong>{{ t('step2_title') }}</strong>
              <p>{{ t('step2_desc') }}</p>
            </div>
          </li>
          <li class="step-item">
            <div class="step-num" aria-hidden="true">3</div>
            <div class="step-body">
              <strong>{{ t('step3_title') }}</strong>
              <p>{{ t('step3_desc') }}</p>
              <div class="pdf-btns">
                <a :href="LOCANDINE_URL" target="_blank" rel="noopener" class="pdf-btn">
                  <span class="pdf-btn-label">{{ t('qr_posters_label') }}</span>
                  <span class="pdf-btn-sub">{{ t('qr_posters_sub') }}</span>
                </a>
                <a :href="TARGHE_URL" target="_blank" rel="noopener" class="pdf-btn">
                  <span class="pdf-btn-label">{{ t('ar_plaques_label') }}</span>
                  <span class="pdf-btn-sub">{{ t('ar_plaques_sub') }}</span>
                </a>
              </div>
            </div>
          </li>
          <li class="step-item">
            <div class="step-num" aria-hidden="true">4</div>
            <div class="step-body">
              <strong>{{ t('step4_title') }}</strong>
              <p>{{ t('step4_t1') }}<br>{{ t('step4_t2') }}<br>{{ t('step4_t3') }}</p>
            </div>
          </li>
          <li v-if="locale === 'it'" class="step-item step-optional">
            <div class="step-num" aria-hidden="true">5</div>
            <div class="step-body">
              <strong>{{ t('step5_title') }} <span class="optional-badge">{{ t('optional_badge') }}</span></strong>
              <p>{{ t('step5_desc') }}</p>
            </div>
          </li>
        </ol>
      </section>

      <!-- CTA -->
      <section class="cta-section" id="accesso" aria-labelledby="cta-heading">
        <div class="cta-card">
          <h2 class="cta-title" id="cta-heading">{{ t('cta_title') }}</h2>
          <p class="cta-desc">{{ t('cta_desc') }}</p>

          <form v-if="formState !== 'sent'" class="cta-form" @submit.prevent="requestAccess" novalidate>
            <div class="input-row">
              <input
                id="email-input"
                v-model="email"
                type="email"
                name="email"
                :placeholder="t('email_placeholder')"
                autocomplete="email"
                required
                :disabled="formState === 'loading'"
                class="email-input"
                :aria-label="t('email_label')"
              />
              <button type="submit" class="submit-btn" :disabled="formState === 'loading'">
                <span v-if="formState === 'loading'" class="btn-spinner" aria-hidden="true"></span>
                <span v-else>{{ t('request_access_btn') }}</span>
              </button>
            </div>
            <p v-if="formState === 'error'" class="form-error" role="alert">{{ errorMsg }}</p>
            <div class="polimi-warn" role="note">
              <span class="polimi-warn-icon" aria-hidden="true">⚠</span>
              <span v-html="t('polimi_warn')"></span>
            </div>
          </form>

          <div v-else class="sent-state">
            <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
              <path d="M20 6L9 17l-5-5" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
            <div>
              <p class="sent-title">{{ t('sent_title') }}</p>
              <p class="sent-desc">{{ t('sent_desc') }}</p>
            </div>
            <!-- dev mode -->
            <a v-if="devLink" :href="devLink" class="dev-link">[dev] Open link -&gt;</a>
          </div>
        </div>
      </section>

    </main>

    <footer class="landing-footer">
      <p>{{ t('footer') }}</p>
    </footer>
  </div>

  <Teleport to="body">
    <div
      v-if="showLangDialog"
      class="lang-overlay"
      role="dialog"
      aria-modal="true"
      :lang="detectedLang"
      @click.self="chooseLang(detectedLang)">
      <div class="lang-dialog">
        <p class="lang-dialog-title">{{ dialogTitle }}</p>
        <p class="lang-dialog-body">{{ dialogBody }}</p>
        <div class="lang-dialog-btns">
          <button class="lang-dialog-primary" @click="chooseLang(detectedLang)">{{ dialogPrimaryBtn }}</button>
          <button class="lang-dialog-secondary" @click="chooseLang(detectedLang === 'it' ? 'en' : 'it')">{{ dialogSecondaryBtn }}</button>
        </div>
      </div>
    </div>
  </Teleport>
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
.topbar-actions {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}
.topbar-lang {
  padding: 0.3rem 0.5rem;
  border-radius: 5px;
  background: transparent;
  color: var(--color-text-muted, #5a5a7a);
  font-size: 0.7rem;
  font-weight: 700;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  border: 1px solid var(--color-border, #d8d4c8);
  cursor: pointer;
  font-family: ui-monospace, monospace;
}
.topbar-lang:hover {
  background: color-mix(in srgb, var(--color-accent, #3a3a8c) 8%, transparent);
  border-color: var(--color-accent, #3a3a8c);
  color: var(--color-accent, #3a3a8c);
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
.section { display: flex; flex-direction: column; gap: 1.25rem; }
.section-title {
  font-size: 1.125rem;
  font-weight: 600;
  letter-spacing: -0.01em;
  margin: 0;
  color: var(--color-text, #1a1a2e);
}

/* ─── Steps ─────────────────────────────────────────────────── */
.steps-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 0;
  border: 1px solid var(--color-border, #d8d4c8);
  border-radius: 12px;
  overflow: hidden;
  background: var(--color-surface, #fff);
}
.step-item {
  display: flex;
  align-items: flex-start;
  gap: 1rem;
  padding: 1.25rem 1.375rem;
  border-bottom: 1px solid var(--color-divider, #e8e5dc);
}
.step-item:last-child { border-bottom: none; }
.step-optional {
  background: color-mix(in srgb, var(--color-bg, #f6f4ee) 60%, transparent);
}
.step-num {
  flex-shrink: 0;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.75rem;
  font-weight: 700;
  font-family: ui-monospace, monospace;
  color: var(--color-accent, #3a3a8c);
  background: color-mix(in srgb, var(--color-accent, #3a3a8c) 10%, transparent);
  margin-top: 1px;
}
.step-optional .step-num {
  color: var(--color-text-faint, #8888aa);
  background: color-mix(in srgb, var(--color-text-faint, #8888aa) 10%, transparent);
}
.step-body {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}
.step-body strong {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.5rem;
  font-size: 0.9375rem;
  font-weight: 600;
  color: var(--color-text, #1a1a2e);
}
.step-body p {
  margin: 0;
  font-size: 0.875rem;
  line-height: 1.6;
  color: var(--color-text-muted, #5a5a7a);
}
.step-body p strong {
  display: inline;
  font-size: inherit;
  font-weight: 600;
  color: var(--color-text, #1a1a2e);
}
.optional-badge {
  font-size: 0.65rem;
  font-weight: 600;
  font-family: ui-monospace, monospace;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  padding: 0.15rem 0.45rem;
  border-radius: 4px;
  background: var(--color-surface-2, #ededf5);
  color: var(--color-text-faint, #8888aa);
  border: 1px solid var(--color-divider, #e8e5dc);
}

/* ─── PDF buttons ───────────────────────────────────────────── */
.pdf-btns {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  margin-top: 0.75rem;
}
.pdf-btn {
  display: flex;
  flex-direction: column;
  gap: 0.1rem;
  padding: 0.75rem 1rem;
  background: var(--color-bg, #f6f4ee);
  border: 1px solid var(--color-border, #d8d4c8);
  border-radius: 8px;
  text-decoration: none;
  color: var(--color-text, #1a1a2e);
  transition: background 150ms ease, border-color 150ms ease;
  min-height: 44px;
}
.pdf-btn:hover {
  background: color-mix(in srgb, var(--color-accent, #3a3a8c) 6%, var(--color-bg, #f6f4ee));
  border-color: var(--color-accent, #3a3a8c);
}
.pdf-btn-label {
  font-size: 0.875rem;
  font-weight: 600;
  color: var(--color-accent, #3a3a8c);
}
.pdf-btn-label::after { content: ' \2192'; }
.pdf-btn-sub {
  font-size: 0.75rem;
  color: var(--color-text-faint, #8888aa);
  font-family: ui-monospace, monospace;
}

/* ─── CTA ───────────────────────────────────────────────────── */
.cta-section { display: flex; flex-direction: column; }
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
  flex-direction: column;
  gap: 0.5rem;
}
.email-input {
  width: 100%;
  padding: 0.75rem 0.875rem;
  font-size: 1rem;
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
  padding: 0.75rem 1.375rem;
  font-size: 0.9375rem;
  font-weight: 600;
  font-family: inherit;
  color: #fff;
  background: var(--color-accent, #3a3a8c);
  border: none;
  border-radius: 8px;
  cursor: pointer;
  transition: background 150ms ease, opacity 150ms ease;
  white-space: nowrap;
  min-height: 44px;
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
.polimi-warn {
  display: flex;
  align-items: flex-start;
  gap: 0.5rem;
  padding: 0.6rem 0.875rem;
  background: #fffbeb;
  border: 1px solid #f59e0b;
  border-radius: 7px;
  font-size: 0.8125rem;
  line-height: 1.5;
  color: #78350f;
}
.polimi-warn-icon {
  flex-shrink: 0;
  font-size: 0.875rem;
  margin-top: 1px;
  color: #d97706;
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
.sent-desc { font-size: 0.875rem; color: var(--color-text-muted, #5a5a7a); margin: 0; line-height: 1.55; }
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
  .input-row { flex-direction: row; }
  .email-input { flex: 1; font-size: 0.9375rem; padding: 0.6875rem 0.875rem; }
  .submit-btn { padding: 0.6875rem 1.375rem; font-size: 0.9rem; }
  .pdf-btns { flex-direction: row; }
  .pdf-btn { flex: 1; }
}

/* Language detection dialog */
.lang-overlay {
  position: fixed;
  inset: 0;
  z-index: 200;
  background: rgba(26, 26, 46, 0.5);
  display: flex;
  align-items: flex-end;
  justify-content: center;
  padding: 1rem;
  backdrop-filter: blur(4px);
  -webkit-backdrop-filter: blur(4px);
}
@media (min-width: 480px) {
  .lang-overlay { align-items: center; }
}
.lang-dialog {
  background: var(--color-surface, #fff);
  border: 1px solid var(--color-border, #d8d4c8);
  border-radius: 16px;
  padding: 1.75rem;
  max-width: 360px;
  width: 100%;
  box-shadow: 0 8px 40px rgba(26, 26, 46, 0.18);
}
.lang-dialog-title {
  font-size: 1rem;
  font-weight: 700;
  color: var(--color-text, #1a1a2e);
  margin: 0 0 0.5rem;
  letter-spacing: -0.01em;
}
.lang-dialog-body {
  font-size: 0.875rem;
  color: var(--color-text-muted, #5a5a7a);
  margin: 0 0 1.25rem;
  line-height: 1.55;
}
.lang-dialog-btns {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}
.lang-dialog-primary {
  padding: 0.7rem 1rem;
  border-radius: 8px;
  background: var(--color-accent, #3a3a8c);
  color: #fff;
  font-size: 0.9rem;
  font-weight: 600;
  border: none;
  cursor: pointer;
  font-family: inherit;
  text-align: center;
}
.lang-dialog-primary:hover { opacity: 0.88; }
.lang-dialog-secondary {
  padding: 0.65rem 1rem;
  border-radius: 8px;
  background: transparent;
  color: var(--color-text-muted, #5a5a7a);
  font-size: 0.875rem;
  font-weight: 500;
  border: 1px solid var(--color-border, #d8d4c8);
  cursor: pointer;
  font-family: inherit;
  text-align: center;
}
.lang-dialog-secondary:hover {
  background: color-mix(in srgb, var(--color-accent, #3a3a8c) 5%, transparent);
  border-color: var(--color-accent, #3a3a8c);
  color: var(--color-accent, #3a3a8c);
}
</style>
