<script setup lang="ts">
import type { FunctionalComponent } from 'vue'
import { computed } from 'vue'
import {
  Archive,
  MessageCircle,
  RefreshCw,
  Settings,
  Users,
  type LucideProps
} from '@lucide/vue'
import AssistantMark from './AssistantMark.vue'

const icons = {
  chat: MessageCircle,
  contacts: Users,
  cabinet: Archive,
  refresh: RefreshCw,
  settings: Settings
} satisfies Record<string, FunctionalComponent<LucideProps>>

const props = withDefaults(
  defineProps<{
    name: 'chat' | 'contacts' | 'cabinet' | 'assistant' | 'refresh' | 'settings'
    size?: number
  }>(),
  { size: 24 }
)

const glyph = computed(() => icons[props.name as keyof typeof icons])
</script>

<template>
  <AssistantMark v-if="name === 'assistant'" class="rail-icon" :data-icon="name" :size="size" />
  <component
    :is="glyph"
    v-else
    class="rail-icon"
    :class="{ 'rail-chat': name === 'chat' }"
    :data-icon="name"
    :size="size"
    :stroke-width="1.5"
    aria-hidden="true"
  />
</template>

<style scoped>
.rail-icon {
  display: block;
  flex-shrink: 0;
  pointer-events: none;
}
[aria-current] > .rail-icon.rail-chat :deep(svg.lucide-message-circle > path:first-child) {
  fill: currentColor;
  stroke: none;
}
[aria-current] > .rail-icon.rail-chat :deep(svg.lucide-message-circle > path:not(:first-child)) {
  stroke: var(--rail-bg);
}
</style>