import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const appSource = readFileSync(new URL('../App.vue', import.meta.url), 'utf8')
const preloadSource = readFileSync(new URL('../../../preload/index.ts', import.meta.url), 'utf8')
const dropSources = [
  '../utils/chat-file-drop.ts',
  '../utils/local-file-path.ts',
  '../components/ChatPane.vue',
  '../components/NwtChatPane.vue',
  '../components/CabinetPane.vue',
  '../components/FileCabinetPanel.vue'
].map((path) => readFileSync(new URL(path, import.meta.url), 'utf8'))

describe('通讯录刷新进度环', () => {
  it('进度环相对刷新按钮定位，避免铺满整列列表', () => {
    expect(appSource).toMatch(/\.list-heading \.contacts-refresh \{[^}]*position:\s*relative;/)
    expect(appSource).toContain('class="contacts-refresh icon-control compact-icon"')
    expect(appSource).toMatch(/\.scan-ring \{[^}]*position:\s*absolute;/)
  })
})

describe('拖拽与粘贴本地路径', () => {
  it('preload 用 webUtils.getPathForFile 暴露磁盘路径', () => {
    expect(preloadSource).toContain(
      "import { contextBridge, ipcRenderer, webUtils } from 'electron'"
    )
    expect(preloadSource).toContain('webUtils.getPathForFile(file)')
    expect(preloadSource).toContain('getPathForFile:')
  })

  it('渲染层拖放和粘贴不再读取已移除的 File.path', () => {
    for (const source of dropSources) {
      expect(source).not.toMatch(/File & \{ path\?: string \}/)
      expect(source).not.toMatch(/\(file as File & \{ path\?: string \}\)\.path/)
    }
    expect(dropSources[0]).toContain('localFilePath')
    expect(dropSources[2]).toContain('localFilePath(file)')
    expect(dropSources[3]).toContain('localFilePath(file)')
    expect(dropSources[4]).toContain('.map(localFilePath)')
    expect(dropSources[5]).toContain('.map(localFilePath)')
  })
})
