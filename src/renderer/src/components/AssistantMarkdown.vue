<script setup lang="ts">
import { defineMarkdownComponent } from '@comark/vue'
import AssistantMarkdownLink from './AssistantMarkdownLink.vue'

const Markdown = defineMarkdownComponent({
  // 与聊天 Markdown 预览一致：不自动 linkify，外链走受控组件。
  linkify: false,
  components: { a: AssistantMarkdownLink },
  class: 'assistant-markdown'
})

defineProps<{
  text: string
  streaming?: boolean
}>()
</script>

<template>
  <Suspense v-if="text">
    <Markdown :value="text" :streaming="streaming" />
  </Suspense>
</template>

<style scoped>
.assistant-markdown {
  --md-edge: var(--control-edge);
  --md-tint: rgba(var(--primary-rgb), 0.09);
  max-width: 100%;
  min-width: 0;
  overflow-wrap: anywhere;
  white-space: normal;
  line-height: 1.8;
  user-select: text;
}
.assistant-markdown :deep(p) {
  white-space: pre-wrap;
}
.assistant-markdown
  :deep(
    :is(p, blockquote, ul, ol, pre, table, h1, h2, h3, h4, h5, h6, hr):not(:first-child)
  ) {
  margin-top: 0.55em;
}
.assistant-markdown :deep(:is(h1, h2, h3, h4, h5, h6)) {
  font-size: 1.08em;
  line-height: 1.4;
}
.assistant-markdown :deep(h1) {
  font-size: 1.25em;
}
.assistant-markdown :deep(h2) {
  font-size: 1.15em;
}
.assistant-markdown :deep(:is(ul, ol)) {
  padding-inline-start: 1.6em;
}
.assistant-markdown :deep(li + li) {
  margin-top: 0.15em;
}
.assistant-markdown :deep(blockquote) {
  border-inline-start: 3px solid var(--md-edge);
  padding-inline-start: 0.7em;
}
.assistant-markdown :deep(hr) {
  border: 0;
  border-top: 1px solid currentColor;
  opacity: 0.5;
}
.assistant-markdown :deep(code) {
  font-family: ui-monospace, Consolas, monospace;
  font-size: 0.95em;
  background: var(--md-tint);
  border-radius: 4px;
  padding: 0.05em 0.25em;
}
.assistant-markdown :deep(pre) {
  max-width: 100%;
  overflow-x: auto;
  padding: 0.55em 0.75em;
  background: var(--md-tint);
  border-radius: var(--radius-control);
  tab-size: 4;
}
.assistant-markdown :deep(pre code) {
  padding: 0;
  background: transparent;
}
.assistant-markdown :deep(table) {
  display: block;
  max-width: 100%;
  overflow-x: auto;
  border-collapse: collapse;
  width: 100%;
  font-size: 0.95em;
}
.assistant-markdown :deep(:is(th, td)) {
  text-align: start;
  border: 1px solid var(--md-edge);
  padding: 0.35em 0.55em;
  min-width: 5.25em;
  vertical-align: top;
}
.assistant-markdown :deep(th) {
  background: var(--md-tint);
  font-weight: 600;
}
.assistant-markdown :deep(.text-link) {
  font: inherit;
  color: var(--primary);
  background: transparent;
  border: 0;
  text-decoration: underline;
  text-underline-offset: 2px;
  overflow-wrap: anywhere;
  max-width: 100%;
  text-align: start;
  cursor: pointer;
  user-select: text;
}
</style>