<script setup lang="ts">
import { parseChatUrl } from '../../../shared/chat-url'

const props = defineProps<{ href?: string }>()

function open(event: MouseEvent): void {
  event.stopPropagation()
  const url = props.href ?? ''
  if (/^https?:\/\//i.test(url)) void window.pantry.openUrl(url)
}
</script>

<template>
  <button
    v-if="href && /^https?:\/\//i.test(href) && parseChatUrl(href)"
    type="button"
    class="text-link"
    :title="href"
    @click="open"
  >
    <slot />
  </button>
  <span v-else><slot /></span>
</template>