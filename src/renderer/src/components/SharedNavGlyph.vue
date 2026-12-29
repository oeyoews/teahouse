<script setup lang="ts">
import { Folder, FolderOpen, RefreshCw } from '@lucide/vue'

defineProps<{
  name: 'cabinet' | 'refresh'
  size: number
  strokeWidth: number
  /** 文件柜：未选中 folder，选中/正在浏览 folder-open */
  open?: boolean
}>()
</script>

<template>
  <FolderOpen
    v-if="name === 'cabinet' && open"
    class="pantry-icon"
    :size="size"
    :stroke-width="strokeWidth"
    aria-hidden="true"
  />
  <Folder
    v-else-if="name === 'cabinet'"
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