<script setup lang="ts">
import { Archive, RefreshCw } from '@lucide/vue'

defineProps<{
  name: 'cabinet' | 'refresh'
  size: number
  strokeWidth: number
}>()
</script>

<template>
  <Archive
    v-if="name === 'cabinet'"
    class="pantry-icon"
    :size="size"
    :stroke-width="strokeWidth"
    aria-hidden="true"
  />
  <RefreshCw
    v-else
    class="pantry-icon"
    :size="size"
    :stroke-width="strokeWidth"
    aria-hidden="true"
  />
</template>