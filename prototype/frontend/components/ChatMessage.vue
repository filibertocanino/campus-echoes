<script setup lang="ts">
interface Citation {
  episode_id: string
  title: string
  wayback_url?: string | null
  image_url?: string | null
  snippet?: string
}

interface Props {
  role: 'user' | 'assistant'
  content: string
  citations?: Citation[]
}

const props = defineProps<Props>()
const { t } = useLocale()

// Rimuove i marker di citazione [cm_...] dal testo visibile - le citation
// chips sotto il messaggio già coprono quella informazione.
const displayContent = computed(() =>
  props.content.replace(/\[cm_[a-z0-9_-]+\]/gi, '').replace(/\s{2,}/g, ' ').trim()
)
</script>

<template>
  <div :class="['msg', `msg-${role}`]">
    <span class="msg-role">{{ role === 'user' ? t('msg_user_role') : t('msg_assistant_role') }}</span>
    <p class="msg-content">{{ displayContent }}</p>
    <div v-if="citations && citations.length > 0" class="msg-citations">
      <CitationChip
        v-for="c in citations"
        :key="c.episode_id"
        :episode-id="c.episode_id"
        :title="c.title"
        :wayback-url="c.wayback_url"
        :image-url="c.image_url"
        :snippet="c.snippet"
      />
    </div>
  </div>
</template>

<style scoped>
.msg {
  display: flex;
  flex-direction: column;
  padding: 0.75rem 1rem;
  border-radius: 12px;
  max-width: 85%;
}

.msg-user {
  align-self: flex-end;
  background: #1a1a2e;
  color: #fff;
}

.msg-assistant {
  align-self: flex-start;
  background: #f4f4f8;
  color: #1a1a2e;
  border: 1px solid #e0e0e8;
}

.msg-role {
  font-size: 0.7rem;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  opacity: 0.7;
  margin-bottom: 0.25rem;
}

.msg-content {
  margin: 0;
  white-space: pre-wrap;
  line-height: 1.4;
}

.msg-citations {
  margin-top: 0.5rem;
  display: flex;
  flex-wrap: wrap;
}
</style>
