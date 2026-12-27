import type { WebContents } from 'electron'

export interface ReloadShortcutInput {
  type: string
  key: string
  control: boolean
  meta: boolean
  alt: boolean
}

/** Chromium 默认的整页刷新快捷键（含硬刷新）。 */
export function isWebContentsReloadShortcut(input: ReloadShortcutInput): boolean {
  if (input.type !== 'keyDown' && input.type !== 'rawKeyDown') return false
  if (input.key === 'F5') return true
  if (input.alt) return false
  if (!(input.control || input.meta)) return false
  return input.key.toLowerCase() === 'r'
}

/** 禁止 Electron 窗口内因快捷键触发 webContents 重载（与 will-navigate 红线互补）。 */
export function attachBlockReloadShortcut(contents: WebContents): void {
  contents.on('before-input-event', (event, input) => {
    if (isWebContentsReloadShortcut(input)) event.preventDefault()
  })
}