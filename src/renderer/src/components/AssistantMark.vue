<script setup lang="ts">
import { Bot } from '@lucide/vue'

withDefaults(defineProps<{ size?: number }>(), { size: 26 })
</script>

<template>
  <Bot
    class="assistant-mark"
    :size="size"
    :stroke-width="1.5"
    aria-hidden="true"
    focusable="false"
  />
</template>

<style scoped>
.assistant-mark {
  display: block;
  flex-shrink: 0;
}
</style>