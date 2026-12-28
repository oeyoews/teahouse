<script setup lang="ts">
import { ref, watch, type Component, type ShallowRef } from 'vue'
import type { AppInfo, SettingsView } from '../../shared/ipc'
import PantryBrandLogo from './components/PantryBrandLogo.vue'
import WindowControls from './components/WindowControls.vue'
import WindowDragStrip from './components/WindowDragStrip.vue'
import { applyAppearance } from './utils/appearance'
import { tr } from './utils/i18n'
import { applyPerformanceProfile } from './utils/performance-profile'
import { useChatStore } from './stores/chat'
import { useGroupsStore } from './stores/groups'
import { usePeersStore } from './stores/peers'

const props = defineProps<{
  snapshot: ShallowRef<SettingsView>
  info: AppInfo
  content: ShallowRef<Component | undefined>
}>()
const main = ref<{ showChat(): void }>()
const inlineTitleBar = props.info.platform === 'win32' || props.info.platform === 'linux'
const chat = useChatStore()
applyPerformanceProfile(props.info)
watch(
  props.snapshot,
  (next) => {
    applyAppearance(next)
    chat.setSelfProfile(props.info.nodeId, next)
  },
  { immediate: true }
)

// 窗口控件先就绪，业务模块加载时就开始订阅并读取列表。主窗默认打开聊天页。
void usePeersStore().init()
void chat.init(() => main.value?.showChat())
void useGroupsStore().init()
</script>

<template>
  <WindowDragStrip
    :info="info"
    class="main-window"
    :class="{ 'inline-titlebar': inlineTitleBar, windows: info.platform === 'win32' }"
  >
    <div class="window-shell">
      <header v-if="inlineTitleBar" class="app-titlebar" data-window-drag>
        <PantryBrandLogo variant="color" :size="16" />
        <span class="app-titlebar-name">{{ tr('茶话间') }}</span>
      </header>
      <WindowControls :info="info" />
      <component
        :is="content.value"
        v-if="content.value"
        ref="main"
        :snapshot="snapshot"
        :info="info"
      />
    </div>
  </WindowDragStrip>
</template>

<style scoped>
/* Windows 和 Linux 顶栏单独占一行。拖动区避开右上角窗口按钮。 */
.window-shell {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
}
.inline-titlebar {
  --titlebar: 32px;
  --window-bar: 52px;
  --window-buttons: 126px; /* 3 个 42px 窗口按钮 */
}
.app-titlebar {
  flex: none;
  display: flex;
  align-items: center;
  gap: 8px;
  height: var(--titlebar);
  padding: 0 calc(var(--window-buttons) + 8px) 0 10px;
  border-bottom: 1px solid var(--line);
  background: var(--bg-list);
  position: relative;
  z-index: 13;
}
.app-titlebar > * {
  pointer-events: none;
}
.app-titlebar-name {
  min-width: 0;
  overflow: hidden;
  color: var(--text-2);
  font-size: 12px;
  font-weight: 600;
  line-height: 1;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.inline-titlebar :deep(.shell) {
  flex: 1;
  min-height: 0;
  height: auto;
}
.inline-titlebar :deep(.drag-strip) {
  height: var(--titlebar);
  right: var(--window-buttons);
}
.inline-titlebar :deep(.content-drag) {
  display: none;
}
.inline-titlebar :deep(.mask) {
  top: var(--titlebar);
}
/* Windows 原生拖动区按矩形命中。顶栏整行可拖，内容区只选标题空白处。 */
.main-window.windows
  :deep(
    :is(
      .app-titlebar,
      .directory-heading,
      .history-head h2,
      .head > .title-text,
      .head-txt,
      .peer-profile-scope
    )
  ) {
  -webkit-app-region: drag;
}
/* 允许点击个人资料、悬停查看被截断的姓名和部门。 */
.main-window.windows :deep(:is(.title-button, .title-text > *, .head-title, .online-count)) {
  -webkit-app-region: no-drag;
}

.inline-titlebar :deep(.win-controls) {
  top: 0;
  width: var(--window-buttons);
  height: calc(var(--titlebar) - 1px);
  align-items: stretch;
  justify-content: flex-end;
}
.inline-titlebar :deep(.ctrl) {
  flex: 0 0 42px;
  height: calc(var(--titlebar) - 1px);
  position: relative;
}
/* 最大化时鼠标推到屏幕右上角仍能直接关闭。 */
.inline-titlebar :deep(.ctrl::before) {
  content: '';
  position: absolute;
  inset: -16px 0 100%;
}
.inline-titlebar :deep(.rail) {
  padding-top: 12px;
}
.inline-titlebar :deep(.history-head) {
  height: var(--window-bar);
  padding-top: 0;
}
</style>
