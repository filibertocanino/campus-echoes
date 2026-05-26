<script setup lang="ts">
definePageMeta({ middleware: 'auth' })

useHead({
  title: 'Campus Echoes',
  meta: [
    { name: 'description', content: 'Esplora la memoria storica del Politecnico di Milano attraverso voce, scansione e riconoscimento di artefatti.' }
  ]
})

interface TaskCard {
  to: string
  tag: string
  title: string
  description: string
  meta: string
  illustration: 'voice' | 'scan' | 'artifact'
}

const tasks: TaskCard[] = [
  {
    to: '/task1',
    tag: 'T1',
    title: 'Esplora con voce',
    description: 'Conversa con voce o testo. 14 episodi reali, ogni risposta con fonte verificabile.',
    meta: 'Conversazione · 14 episodi',
    illustration: 'voice'
  },
  {
    to: '/task2',
    tag: 'T2',
    title: 'Inquadra locandina evento',
    description: 'Scansiona il QR code sulla locandina di un evento passato, poi fai domande vocali sulla sua storia.',
    meta: 'QR · locandine eventi',
    illustration: 'scan'
  },
  {
    to: '/task3',
    tag: 'T3',
    title: 'Inquadra targa spazio',
    description: 'Punta la camera sulla targa di uno spazio storico: il sistema riconosce il luogo e ne racconta la memoria.',
    meta: 'NFT · targhe spazi',
    illustration: 'artifact'
  }
]
</script>

<template>
  <div class="home">
    <!-- Eyebrow -->
    <div class="eyebrow">
      <span class="eyebrow-dot" aria-hidden="true"></span>
      <span class="eyebrow-text">Archivio orale · Politecnico di Milano</span>
    </div>

    <h1 class="home-title">
      Esplora la <em>memoria</em> del campus.
    </h1>
    <p class="home-subtitle">
      Tre modi per ascoltare le voci che abitano gli spazi storici del Politecnico
      di Milano. Scegli da dove iniziare.
    </p>

    <!-- ============== Cards ============== -->
    <ul class="task-grid" role="list">
      <li v-for="(task, i) in tasks" :key="task.to" class="task-grid-cell">
        <NuxtLink :to="task.to" class="task-card" :data-illustration="task.illustration">
          <div class="task-card-frame">
            <span class="task-tag">{{ task.tag }}</span>
            <span class="task-index" aria-hidden="true">0{{ i + 1 }}</span>
          </div>

          <div class="task-illustration" aria-hidden="true">
            <!-- Voice waveform -->
            <svg v-if="task.illustration === 'voice'" viewBox="0 0 120 80" class="illu">
              <g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
                <line x1="14"  y1="40" x2="14"  y2="40" class="bar bar-1" />
                <line x1="26"  y1="32" x2="26"  y2="48" class="bar bar-2" />
                <line x1="38"  y1="22" x2="38"  y2="58" class="bar bar-3" />
                <line x1="50"  y1="14" x2="50"  y2="66" class="bar bar-4" />
                <line x1="62"  y1="8"  x2="62"  y2="72" class="bar bar-5" />
                <line x1="74"  y1="18" x2="74"  y2="62" class="bar bar-6" />
                <line x1="86"  y1="28" x2="86"  y2="52" class="bar bar-7" />
                <line x1="98"  y1="34" x2="98"  y2="46" class="bar bar-8" />
                <line x1="110" y1="40" x2="110" y2="40" class="bar bar-9" />
              </g>
              <circle cx="60" cy="40" r="3" fill="currentColor" opacity="0.4" />
            </svg>

            <!-- QR / scan corners -->
            <svg v-else-if="task.illustration === 'scan'" viewBox="0 0 120 80" class="illu">
              <g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
                <path d="M22 22 L22 14 L30 14" />
                <path d="M98 22 L98 14 L90 14" />
                <path d="M22 58 L22 66 L30 66" />
                <path d="M98 58 L98 66 L90 66" />
              </g>
              <g fill="currentColor">
                <rect x="44" y="28" width="8" height="8" rx="1" />
                <rect x="56" y="28" width="4" height="8" rx="1" opacity="0.5" />
                <rect x="64" y="28" width="8" height="4" rx="1" opacity="0.7" />
                <rect x="44" y="40" width="4" height="4" rx="1" opacity="0.6" />
                <rect x="52" y="40" width="8" height="4" rx="1" />
                <rect x="64" y="40" width="4" height="8" rx="1" opacity="0.5" />
                <rect x="44" y="48" width="8" height="4" rx="1" opacity="0.7" />
                <rect x="56" y="48" width="4" height="4" rx="1" />
                <rect x="64" y="44" width="8" height="8" rx="1" opacity="0.5" />
              </g>
              <line x1="20" y1="40" x2="100" y2="40"
                    stroke="currentColor" stroke-width="1" opacity="0.35"
                    stroke-dasharray="3 3" />
            </svg>

            <!-- Artifact (frame on a pedestal) -->
            <svg v-else viewBox="0 0 120 80" class="illu">
              <g fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round">
                <rect x="34" y="14" width="52" height="38" rx="2" />
                <path d="M40 46 L52 32 L62 40 L74 26 L80 46" />
                <circle cx="68" cy="24" r="3" fill="currentColor" stroke="none" opacity="0.7" />
                <line x1="30" y1="58" x2="90" y2="58" />
                <line x1="36" y1="58" x2="36" y2="68" />
                <line x1="84" y1="58" x2="84" y2="68" />
                <line x1="26" y1="68" x2="94" y2="68" />
              </g>
            </svg>
          </div>

          <div class="task-body">
            <h2 class="task-title">{{ task.title }}</h2>
            <p class="task-desc">{{ task.description }}</p>
          </div>

          <div class="task-foot">
            <span class="task-meta">{{ task.meta }}</span>
            <span class="task-cta" aria-hidden="true">
              Inizia
              <svg viewBox="0 0 16 16" width="14" height="14" class="task-cta-arrow">
                <path d="M3 8 H13 M9 4 L13 8 L9 12"
                      fill="none" stroke="currentColor" stroke-width="1.5"
                      stroke-linecap="round" stroke-linejoin="round" />
              </svg>
            </span>
          </div>
        </NuxtLink>
      </li>
    </ul>

    <!-- ============== Note di campo ============== -->
    <section class="field-note" aria-label="Nota di ricerca">
      <div class="field-note-rail" aria-hidden="true"></div>
      <div class="field-note-body">
        <span class="field-note-label">Nota di ricerca</span>
        <p>
          Le risposte sono generate a partire da fonti d'archivio verificabili.
          Ogni episodio citato riporta il link alla fonte originale - puoi verificare con un tap.
        </p>
      </div>
    </section>

    <div class="home-footer-row">
      <a href="https://campus-echoes.filibertocanino.it/beta-guide.pdf" target="_blank" rel="noopener" class="guide-link-small">
        Materiale per beta tester (PDF) →
      </a>
    </div>
  </div>
</template>

<style scoped>
.home {
  width: 100%;
  max-width: 920px;
  margin: 0 auto;
}

/* Eyebrow */
.eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.375rem 0.75rem;
  border: 1px solid var(--color-border);
  border-radius: 999px;
  background: var(--color-surface);
  font-size: 0.75rem;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--color-text-muted);
  margin-bottom: 1.25rem;
}
.eyebrow-dot {
  width: 6px; height: 6px; border-radius: 50%;
  background: var(--color-accent);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--color-accent) 18%, transparent);
}
.eyebrow-text { font-weight: 500; }

/* Title */
.home-title {
  font-size: clamp(2rem, 5vw + 0.5rem, 3rem);
  font-weight: 700;
  line-height: 1.08;
  letter-spacing: -0.02em;
  margin: 0 0 0.875rem 0;
  color: var(--color-text);
  text-wrap: balance;
}
.home-title em {
  font-style: italic;
  font-weight: 500;
  color: var(--color-accent);
  font-family: 'Spectral', 'Iowan Old Style', Georgia, serif;
}
.home-subtitle {
  font-size: 1.0625rem;
  color: var(--color-text-muted);
  margin: 0 0 2.5rem 0;
  max-width: 56ch;
  text-wrap: pretty;
}

/* Grid */
.task-grid {
  list-style: none;
  margin: 0 0 3rem 0;
  padding: 0;
  display: grid;
  grid-template-columns: 1fr;
  gap: 1rem;
}
.task-grid-cell { display: flex; }

/* Card */
.task-card {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 1rem;
  width: 100%;
  padding: 1.25rem;
  text-decoration: none;
  color: var(--color-text);
  background:
    linear-gradient(180deg,
      var(--color-surface) 0%,
      color-mix(in srgb, var(--color-surface) 80%, var(--color-surface-2)) 100%);
  border: 1px solid var(--color-border);
  border-radius: 14px;
  box-shadow: var(--shadow-sm);
  overflow: hidden;
  isolation: isolate;
  transition:
    transform 200ms ease,
    box-shadow 200ms ease,
    border-color 200ms ease,
    background-color 200ms ease;
}
.task-card::before {
  content: '';
  position: absolute;
  inset: 0;
  background:
    radial-gradient(circle at 100% 0%,
      color-mix(in srgb, var(--color-accent) 10%, transparent) 0%,
      transparent 50%);
  opacity: 0.55;
  pointer-events: none;
  transition: opacity 200ms ease;
  z-index: -1;
}
.task-card:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-md);
  border-color: var(--color-border-strong);
}
.task-card:hover::before { opacity: 1; }

/* Frame (tag + index) */
.task-card-frame {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.task-tag {
  display: inline-flex;
  align-items: center;
  height: 22px;
  padding: 0 0.5rem;
  font-family: ui-monospace, 'SF Mono', Menlo, monospace;
  font-size: 0.7rem;
  font-weight: 600;
  letter-spacing: 0.08em;
  color: var(--color-accent);
  background: var(--color-accent-soft);
  border-radius: 4px;
}
.task-index {
  font-family: 'Spectral', 'Iowan Old Style', Georgia, serif;
  font-style: italic;
  font-size: 0.875rem;
  color: var(--color-text-faint);
}

/* Illustration */
.task-illustration {
  position: relative;
  height: 96px;
  border-radius: 10px;
  background: var(--color-surface-sunken);
  border: 1px solid var(--color-divider);
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--color-accent);
  overflow: hidden;
}
.task-illustration::after {
  content: '';
  position: absolute;
  inset: 0;
  background-image:
    repeating-linear-gradient(
      45deg,
      transparent 0 6px,
      color-mix(in srgb, var(--color-text) 3%, transparent) 6px 7px
    );
  opacity: 0.5;
  pointer-events: none;
}
.illu { width: 70%; height: auto; }

/* Voice bars animation on hover */
.task-card:hover .bar {
  animation: pulse 1.4s ease-in-out infinite;
}
.bar-1 { animation-delay: 0.00s; }
.bar-2 { animation-delay: 0.05s; }
.bar-3 { animation-delay: 0.10s; }
.bar-4 { animation-delay: 0.15s; }
.bar-5 { animation-delay: 0.20s; }
.bar-6 { animation-delay: 0.25s; }
.bar-7 { animation-delay: 0.30s; }
.bar-8 { animation-delay: 0.35s; }
.bar-9 { animation-delay: 0.40s; }
@keyframes pulse {
  0%, 100% { transform: scaleY(0.7); transform-origin: center; }
  50%      { transform: scaleY(1.15); transform-origin: center; }
}

/* Body */
.task-body { display: flex; flex-direction: column; gap: 0.375rem; }
.task-title {
  font-size: 1.125rem;
  font-weight: 600;
  margin: 0;
  letter-spacing: -0.01em;
  color: var(--color-text);
}
.task-desc {
  font-size: 0.9375rem;
  color: var(--color-text-muted);
  margin: 0;
  line-height: 1.5;
  text-wrap: pretty;
}

/* Foot */
.task-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-top: 0.875rem;
  border-top: 1px dashed var(--color-divider);
  margin-top: auto;
}
.task-meta {
  font-size: 0.75rem;
  color: var(--color-text-faint);
  font-family: ui-monospace, 'SF Mono', Menlo, monospace;
}
.task-cta {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  font-size: 0.8125rem;
  font-weight: 600;
  color: var(--color-accent);
}
.task-cta-arrow { transition: transform 200ms ease; }
.task-card:hover .task-cta-arrow { transform: translateX(3px); }

/* Field note */
.field-note {
  display: flex;
  gap: 0.875rem;
  padding: 1rem 1.25rem;
  background: var(--color-surface);
  border: 1px solid var(--color-divider);
  border-radius: 10px;
}
.field-note-rail {
  width: 3px;
  flex-shrink: 0;
  background: var(--color-accent);
  border-radius: 2px;
  opacity: 0.5;
}
.field-note-body { display: flex; flex-direction: column; gap: 0.25rem; }
.field-note-label {
  font-size: 0.7rem;
  font-weight: 600;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--color-text-muted);
}
.field-note p {
  margin: 0;
  font-size: 0.875rem;
  color: var(--color-text-muted);
  line-height: 1.55;
}
.kbd {
  display: inline-block;
  padding: 0.05rem 0.35rem;
  border: 1px solid var(--color-border);
  border-radius: 4px;
  background: var(--color-surface-2);
  color: var(--color-text);
  font-family: ui-monospace, 'SF Mono', Menlo, monospace;
  font-size: 0.78em;
}

.home-footer-row {
  display: flex;
  justify-content: center;
  padding: 0.5rem 0 1rem;
}
.guide-link-small {
  font-size: 0.8125rem;
  color: var(--color-text-faint);
  text-decoration: underline dotted;
}

/* ---- Breakpoints ------------------------------------------ */
@media (min-width: 640px) {
  .home-subtitle { font-size: 1.125rem; margin-bottom: 3rem; }
  .task-grid { grid-template-columns: repeat(2, 1fr); gap: 1.25rem; }
  .task-illustration { height: 110px; }
}
@media (min-width: 960px) {
  .task-grid { grid-template-columns: repeat(3, 1fr); }
  .task-illustration { height: 130px; }
  .task-card { padding: 1.5rem; }
}
</style>
