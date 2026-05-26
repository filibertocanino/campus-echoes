<script setup lang="ts">
import { ref } from 'vue'
import { useTheme } from '~/composables/useTheme'

const { theme, toggleTheme } = useTheme()

const menuOpen = ref(false)
function openMenu()  { menuOpen.value = true }
function closeMenu() { menuOpen.value = false }
function toggleMenu(){ menuOpen.value = !menuOpen.value }

async function logout() {
  localStorage.removeItem('mita_session')
  closeMenu()
  await navigateTo('/')
}
</script>

<template>
  <div class="site-shell">
    <!-- ==================== HEADER ==================== -->
    <header class="site-header">
      <div class="header-inner">
        <NuxtLink to="/app" class="brand" @click="closeMenu">
          <span class="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="22" height="22">
              <circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" stroke-width="1.5" />
              <path d="M6 12 L10 12 L12 7 L14 17 L16 12 L18 12"
                    fill="none" stroke="currentColor" stroke-width="1.5"
                    stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </span>
          <span class="brand-text">
            <span class="brand-name">Campus Echoes</span>
          </span>
        </NuxtLink>

        <!-- Nav inline su desktop -->
        <nav class="nav-inline" aria-label="Navigazione principale">
          <NuxtLink to="/app" class="nav-link" exact-active-class="is-active">Home</NuxtLink>
          <NuxtLink to="/task1" class="nav-link" active-class="is-active">T1 · Voce</NuxtLink>
          <NuxtLink to="/task2" class="nav-link" active-class="is-active">T2 · QR</NuxtLink>
          <NuxtLink to="/task3" class="nav-link" active-class="is-active">T3 · Targa</NuxtLink>
        </nav>

        <div class="header-actions">
          <ClientOnly>
            <button
              type="button"
              class="icon-btn theme-btn"
              :aria-label="theme === 'dark' ? 'Passa al tema chiaro' : 'Passa al tema scuro'"
              :title="theme === 'dark' ? 'Tema chiaro' : 'Tema scuro'"
              @click="toggleTheme">
              <span class="icon-glyph">{{ theme === 'dark' ? '☀️' : '🌙' }}</span>
            </button>
            <template #fallback>
              <button type="button" class="icon-btn theme-btn" aria-label="Cambia tema">
                <span class="icon-glyph">🌙</span>
              </button>
            </template>
          </ClientOnly>

          <button
            type="button"
            class="icon-btn burger-btn"
            :aria-expanded="menuOpen"
            aria-controls="mobile-drawer"
            aria-label="Apri menu di navigazione"
            @click="toggleMenu">
            <span class="icon-glyph">☰</span>
          </button>
        </div>
      </div>
      <div class="header-rule" aria-hidden="true"></div>
    </header>

    <!-- ==================== MOBILE DRAWER ==================== -->
    <Transition name="drawer-fade">
      <div
        v-if="menuOpen"
        class="drawer-backdrop"
        @click="closeMenu"
        aria-hidden="true"></div>
    </Transition>

    <Transition name="drawer-slide">
      <aside
        v-if="menuOpen"
        id="mobile-drawer"
        class="drawer"
        role="dialog"
        aria-modal="true"
        aria-label="Menu di navigazione">
        <div class="drawer-head">
          <span class="drawer-title">Navigazione</span>
          <button
            type="button"
            class="icon-btn"
            aria-label="Chiudi menu"
            @click="closeMenu">
            <span class="icon-glyph">✕</span>
          </button>
        </div>
        <nav class="drawer-nav" aria-label="Menu mobile">
          <NuxtLink to="/app" class="drawer-link" @click="closeMenu">
            <span class="drawer-link-arrow" aria-hidden="true">←</span>
            <span class="drawer-link-text">Home</span>
          </NuxtLink>
          <NuxtLink to="/task1" class="drawer-link" @click="closeMenu">
            <span class="drawer-link-tag">T1</span>
            <span class="drawer-link-text">Esplora con voce</span>
          </NuxtLink>
          <NuxtLink to="/task2" class="drawer-link" @click="closeMenu">
            <span class="drawer-link-tag">T2</span>
            <span class="drawer-link-text">Inquadra locandina evento</span>
          </NuxtLink>
          <NuxtLink to="/task3" class="drawer-link" @click="closeMenu">
            <span class="drawer-link-tag">T3</span>
            <span class="drawer-link-text">Inquadra targa spazio</span>
          </NuxtLink>
          <a href="https://campus-echoes.filibertocanino.it/beta-guide.pdf" target="_blank" rel="noopener" class="drawer-link">
            <span class="drawer-link-tag">PDF</span>
            <span class="drawer-link-text">Guida beta tester</span>
          </a>
          <button type="button" class="drawer-link drawer-link-logout" @click="logout">
            <span class="drawer-link-tag">↩</span>
            <span class="drawer-link-text">Esci</span>
          </button>
        </nav>
        <div class="drawer-foot">
          <span>Politecnico di Milano</span>
          <span>Prototipo di ricerca</span>
        </div>
      </aside>
    </Transition>

    <!-- ==================== MAIN ==================== -->
    <main class="site-main"><slot /></main>

  </div>
</template>

<style scoped>
/* ---- Shell ------------------------------------------------- */
.site-shell {
  display: flex;
  flex-direction: column;
  height: 100%;
  width: 100%;
  background:
    var(--grain),
    var(--color-bg);
}

/* ---- Header ------------------------------------------------ */
.site-header {
  position: sticky;
  top: 0;
  z-index: 30;
  background: color-mix(in srgb, var(--color-surface) 92%, transparent);
  backdrop-filter: saturate(140%) blur(8px);
  -webkit-backdrop-filter: saturate(140%) blur(8px);
}
.header-inner {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  max-width: 1200px;
  margin: 0 auto;
  padding: 0.75rem 1.25rem;
}
.header-rule {
  height: 1px;
  background: linear-gradient(
    90deg,
    transparent 0%,
    var(--color-border) 20%,
    var(--color-border-strong) 50%,
    var(--color-border) 80%,
    transparent 100%
  );
}

/* Brand */
.brand {
  display: inline-flex;
  align-items: center;
  gap: 0.625rem;
  text-decoration: none;
  color: var(--color-text);
  padding: 0.25rem 0.25rem 0.25rem 0;
  border-radius: 6px;
}
.brand-mark {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border: 1px solid var(--color-border-strong);
  border-radius: 8px;
  color: var(--color-accent);
  background: var(--color-surface);
  flex-shrink: 0;
}
.brand-text {
  display: inline-flex;
  align-items: baseline;
  gap: 0.4rem;
  white-space: nowrap;
}
.brand-name {
  font-weight: 700;
  letter-spacing: 0.08em;
  font-size: 0.95rem;
}
.brand-sep { color: var(--color-text-faint); }
.brand-sub {
  font-style: italic;
  color: var(--color-text-muted);
  font-size: 0.95rem;
}

/* Inline nav (desktop) */
.nav-inline {
  display: none;
  align-items: center;
  gap: 0.25rem;
  margin-left: auto;
}
.nav-link {
  text-decoration: none;
  color: var(--color-text-muted);
  font-size: 0.875rem;
  font-weight: 500;
  padding: 0.5rem 0.75rem;
  border-radius: 6px;
  transition: background-color 200ms ease, color 200ms ease;
}
.nav-link:hover { color: var(--color-text); background: var(--color-surface-2); }
.nav-link.is-active {
  color: var(--color-text);
  background: var(--color-accent-soft);
}

/* Header actions */
.header-actions {
  margin-left: auto;
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
}

.icon-btn {
  appearance: none;
  border: 1px solid var(--color-border);
  background: var(--color-surface);
  color: var(--color-text);
  width: 36px;
  height: 36px;
  border-radius: 8px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background-color 200ms ease, border-color 200ms ease, transform 200ms ease;
}
.icon-btn:hover {
  background: var(--color-surface-2);
  border-color: var(--color-border-strong);
}
.icon-btn:active { transform: scale(0.96); }
.icon-glyph { font-size: 1rem; line-height: 1; }

/* Burger visible only on mobile */
.burger-btn { display: inline-flex; }

/* ---- Drawer ------------------------------------------------ */
.drawer-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(15, 15, 28, 0.45);
  z-index: 40;
}
.drawer {
  position: fixed;
  top: 0;
  right: 0;
  bottom: 0;
  width: min(86vw, 320px);
  background: var(--color-surface);
  border-left: 1px solid var(--color-border);
  box-shadow: var(--shadow-lg);
  z-index: 41;
  display: flex;
  flex-direction: column;
}
.drawer-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 1rem 1.25rem;
  border-bottom: 1px solid var(--color-divider);
}
.drawer-title {
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: var(--color-text-muted);
}
.drawer-nav {
  display: flex;
  flex-direction: column;
  padding: 0.75rem;
  gap: 0.25rem;
  flex: 1;
}
.drawer-link {
  display: flex;
  align-items: center;
  gap: 0.875rem;
  padding: 0.875rem 0.75rem;
  border-radius: 8px;
  text-decoration: none;
  color: var(--color-text);
  font-weight: 500;
  transition: background-color 200ms ease;
}
.drawer-link:hover { background: var(--color-surface-2); }
.drawer-link.router-link-active { background: var(--color-accent-soft); }
.drawer-link-arrow {
  width: 28px; text-align: center;
  color: var(--color-text-muted);
}
.drawer-link-tag {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 28px;
  height: 22px;
  padding: 0 6px;
  border: 1px solid var(--color-border-strong);
  border-radius: 4px;
  font-family: ui-monospace, 'SF Mono', Menlo, monospace;
  font-size: 0.7rem;
  color: var(--color-text-muted);
}
.drawer-link-text { flex: 1; }
.drawer-link-logout {
  width: 100%;
  background: transparent;
  border: none;
  font-size: inherit;
  font-family: inherit;
  text-align: left;
  cursor: pointer;
  color: var(--color-text);
}
.drawer-foot {
  padding: 1rem 1.25rem;
  border-top: 1px solid var(--color-divider);
  display: flex;
  flex-direction: column;
  gap: 0.125rem;
  font-size: 0.7rem;
  color: var(--color-text-faint);
}

/* Drawer animations */
.drawer-slide-enter-active,
.drawer-slide-leave-active { transition: transform 220ms ease; }
.drawer-slide-enter-from,
.drawer-slide-leave-to { transform: translateX(100%); }

.drawer-fade-enter-active,
.drawer-fade-leave-active { transition: opacity 200ms ease; }
.drawer-fade-enter-from,
.drawer-fade-leave-to { opacity: 0; }

/* ---- Main -------------------------------------------------- */
.site-main {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  width: 100%;
  max-width: 1200px;
  margin: 0 auto;
  padding: 1rem 1.25rem;
  overflow-y: auto;
}

/* ============================================================
   Breakpoints
   ============================================================ */
@media (min-width: 640px) {
  .nav-inline { display: inline-flex; }
  .burger-btn { display: none; }
  .header-inner { padding: 0.875rem 1.5rem; }
  .nav-inline ~ .header-actions { margin-left: 0; }
}
</style>
