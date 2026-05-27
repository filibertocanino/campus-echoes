<script setup lang="ts">
interface Props {
  episodeId: string
  title: string
  waybackUrl?: string | null
  imageUrl?: string | null
  snippet?: string
}

const props = defineProps<Props>()
const { t } = useLocale()

const disabled = computed(() => !props.waybackUrl)

const imgVisible = ref(true)
const onImgError = () => { imgVisible.value = false }
</script>

<template>
  <a
    :href="waybackUrl ?? undefined"
    :class="['chip', { disabled, 'chip-with-img': imageUrl && imgVisible }]"
    target="_blank"
    rel="noopener noreferrer"
    :aria-label="`${t('open_source_label')} ${title}`"
    role="link"
    :title="snippet ?? title"
  >
    <img
      v-if="imageUrl && imgVisible"
      :src="imageUrl"
      class="chip-thumb"
      alt=""
      aria-hidden="true"
      @error="onImgError"
    >
    <span v-else class="chip-icon">📎</span>
    <span class="chip-title">{{ title }}</span>
  </a>
</template>

<style scoped>
.chip {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.25rem 0.6rem;
  margin: 0.25rem 0.25rem 0 0;
  font-size: 0.8rem;
  background: #eef0fa;
  color: #1a1a2e;
  border: 1px solid #c7cce5;
  border-radius: 999px;
  text-decoration: none;
  max-width: 280px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  cursor: pointer;
  transition: background 0.15s, border-color 0.15s;
}

.chip-with-img {
  border-radius: 8px;
  padding: 0.2rem 0.6rem 0.2rem 0.2rem;
}

.chip:hover:not(.disabled) {
  background: #dde2f5;
  border-color: #1a1a2e;
}

.chip.disabled {
  opacity: 0.6;
  cursor: default;
  pointer-events: none;
}

.chip-thumb {
  width: 40px;
  height: 40px;
  object-fit: cover;
  border-radius: 5px;
  flex-shrink: 0;
}

.chip-icon {
  font-size: 0.85rem;
}

.chip-title {
  overflow: hidden;
  text-overflow: ellipsis;
}
</style>
