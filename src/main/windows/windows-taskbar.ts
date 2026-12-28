import { app, type BrowserWindow } from 'electron'

/** Windows 任务栏 / 开始菜单显示名（决议 #60）：安装路径保持 ASCII，界面显示「茶话间」。 */
export const WINDOWS_DISPLAY_NAME = '茶话间'

export interface WindowsTaskbarIdentity {
  appId: string
  displayName?: string
}

type TaskbarWindow = Pick<BrowserWindow, 'isDestroyed' | 'setAppDetails' | 'setThumbnailToolTip'>

function windowsRelaunchCommand(): string {
  if (app.isPackaged) return `"${process.execPath}"`
  return `"${process.execPath}" "${app.getAppPath()}"`
}

/** 覆盖固定快捷方式 / exe 英文名，让任务栏悬浮显示「茶话间」。 */
export function applyWindowsTaskbarIdentity(
  win: TaskbarWindow,
  identity: WindowsTaskbarIdentity
): void {
  if (process.platform !== 'win32' || win.isDestroyed()) return
  const displayName = identity.displayName?.trim() || WINDOWS_DISPLAY_NAME
  win.setAppDetails({
    appId: identity.appId,
    appIconPath: process.execPath,
    appIconIndex: 0,
    relaunchCommand: windowsRelaunchCommand(),
    relaunchDisplayName: displayName
  })
  win.setThumbnailToolTip(displayName)
}
