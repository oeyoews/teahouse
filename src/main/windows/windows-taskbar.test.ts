import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'

const electronMock = vi.hoisted(() => ({
  app: {
    isPackaged: true,
    getAppPath: vi.fn(() => 'D:\\Workspace\\teahouse')
  }
}))

vi.mock('electron', () => ({
  app: electronMock.app
}))

const originalPlatform = process.platform
const originalExecPath = process.execPath

function setPlatform(platform: NodeJS.Platform): void {
  Object.defineProperty(process, 'platform', {
    configurable: true,
    value: platform
  })
}

afterEach(() => {
  setPlatform(originalPlatform)
  Object.defineProperty(process, 'execPath', {
    configurable: true,
    value: originalExecPath
  })
  electronMock.app.isPackaged = true
  vi.resetModules()
})

describe('windows taskbar identity', () => {
  it('Windows 主窗任务栏显示名固定为茶话间', async () => {
    setPlatform('win32')
    Object.defineProperty(process, 'execPath', {
      configurable: true,
      value: 'C:\\Users\\Administrator\\AppData\\Local\\Programs\\Teahouse\\Teahouse.exe'
    })
    const { applyWindowsTaskbarIdentity, WINDOWS_DISPLAY_NAME } = await import('./windows-taskbar')
    const win = {
      isDestroyed: vi.fn(() => false),
      setAppDetails: vi.fn(),
      setThumbnailToolTip: vi.fn()
    }

    applyWindowsTaskbarIdentity(win, { appId: 'com.pantry.app' })

    expect(WINDOWS_DISPLAY_NAME).toBe('茶话间')
    expect(win.setAppDetails).toHaveBeenCalledWith({
      appId: 'com.pantry.app',
      appIconPath: 'C:\\Users\\Administrator\\AppData\\Local\\Programs\\Teahouse\\Teahouse.exe',
      appIconIndex: 0,
      relaunchCommand:
        '"C:\\Users\\Administrator\\AppData\\Local\\Programs\\Teahouse\\Teahouse.exe"',
      relaunchDisplayName: '茶话间'
    })
    expect(win.setThumbnailToolTip).toHaveBeenCalledWith('茶话间')
  })

  it('非 Windows 或窗口已销毁时不改任务栏属性', async () => {
    setPlatform('linux')
    const { applyWindowsTaskbarIdentity } = await import('./windows-taskbar')
    const win = {
      isDestroyed: vi.fn(() => false),
      setAppDetails: vi.fn(),
      setThumbnailToolTip: vi.fn()
    }

    applyWindowsTaskbarIdentity(win, { appId: 'com.pantry.app' })
    expect(win.setAppDetails).not.toHaveBeenCalled()

    setPlatform('win32')
    win.isDestroyed.mockReturnValue(true)
    applyWindowsTaskbarIdentity(win, { appId: 'com.pantry.app' })
    expect(win.setAppDetails).not.toHaveBeenCalled()
    expect(win.setThumbnailToolTip).not.toHaveBeenCalled()
  })

  it('打包配置保持 ASCII 产物名，同时把 Windows 显示名写成茶话间', () => {
    const pkg = JSON.parse(readFileSync(join(process.cwd(), 'package.json'), 'utf8')) as {
      build: {
        productName: string
        afterSign: string
        nsis: { shortcutName: string; uninstallDisplayName: string; include: string }
      }
    }
    expect(pkg.build.productName).toBe('Teahouse')
    expect(pkg.build.nsis.shortcutName).toBe('茶话间')
    expect(pkg.build.nsis.uninstallDisplayName).toBe('茶话间 ${version}')
    expect(pkg.build.nsis.include).toBe('build/installer.nsh')
    expect(pkg.build.afterSign).toBe('scripts/set-win-display-name.cjs')
  })
})
