<script setup lang="ts">
definePageMeta({ layout: false })
const { setLocale, t } = useLocale()

useHead({ title: 'Access - Campus Echoes' })

const route = useRoute()
const config = useRuntimeConfig()

const status = ref<'pending' | 'ok' | 'error'>('pending')
const errorMsg = ref('')

onMounted(async () => {
  const lang = route.query.lang as string
  if (lang === 'it' || lang === 'en') setLocale(lang)

  const token = route.query.token as string
  if (!token) {
    status.value = 'error'
    errorMsg.value = t('access_invalid')
    return
  }
  const baseUrl = config.public.apiBaseUrl
  if (!baseUrl) {
    status.value = 'error'
    errorMsg.value = t('service_temporarily_unavailable')
    return
  }
  try {
    const data = await $fetch<{ ok: boolean; session: string; email: string }>(
      `${baseUrl}/auth/validate?token=${encodeURIComponent(token)}`
    )
    if (data.ok && data.session) {
      localStorage.setItem('mita_session', data.session)
      const next = (route.query.next as string) || '/app'
      await navigateTo(next)
    } else {
      throw new Error('invalid')
    }
  } catch {
    status.value = 'error'
    errorMsg.value = t('access_expired')
  }
})
</script>

<template>
  <div class="access-page">
    <div class="access-card">
      <div v-if="status === 'pending'" class="state-pending">
        <div class="spinner" aria-hidden="true"></div>
        <p>{{ t('access_verifying') }}</p>
      </div>

      <div v-else-if="status === 'error'" class="state-error">
        <svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
          <circle cx="12" cy="12" r="10" />
          <line x1="12" y1="8" x2="12" y2="12" stroke-linecap="round" />
          <circle cx="12" cy="16" r="0.5" fill="currentColor" />
        </svg>
        <p>{{ errorMsg }}</p>
        <NuxtLink to="/" class="back-link">{{ t('back_home') }}</NuxtLink>
      </div>
    </div>
  </div>
</template>

<style scoped>
.access-page {
  min-height: 100dvh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--color-bg, #f6f4ee);
  font-family: 'Inter', system-ui, sans-serif;
}

.access-card {
  width: 100%;
  max-width: 360px;
  padding: 2.5rem;
  background: var(--color-surface, #fff);
  border: 1px solid var(--color-border, #e0ddd5);
  border-radius: 16px;
  box-shadow: 0 2px 16px rgba(26, 26, 46, 0.07);
  text-align: center;
}

.state-pending, .state-error {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1rem;
  color: var(--color-text, #1a1a2e);
}

.state-error { color: #b33a2e; }
.state-error p { margin: 0; font-size: 0.9375rem; }

.spinner {
  width: 32px;
  height: 32px;
  border: 2.5px solid var(--color-border, #e0ddd5);
  border-top-color: var(--color-accent, #3a3a8c);
  border-radius: 50%;
  animation: spin 0.75s linear infinite;
}
@keyframes spin { to { transform: rotate(360deg); } }

.back-link {
  display: inline-block;
  margin-top: 0.5rem;
  font-size: 0.875rem;
  color: var(--color-accent, #3a3a8c);
  text-decoration: none;
}
.back-link:hover { text-decoration: underline; }
</style>
