import { release } from 'node:os'

/** Windows 11 起始内部版本。更早的系统没有 DWM 窗口圆角。 */
export const WINDOWS_11_BUILD = 22000

export function windowsBuildNumber(osRelease = release()): number {
  const build = Number.parseInt(osRelease.split('.')[2] ?? '', 10)
  return Number.isFinite(build) ? build : 0
}

/** 仅 Windows 11 及以上支持 Electron 无边框窗口圆角。 */
export function supportsWindowsRoundedCorners(
  platform: NodeJS.Platform = process.platform,
  osRelease = release()
): boolean {
  return platform === 'win32' && windowsBuildNumber(osRelease) >= WINDOWS_11_BUILD
}

/** 无边框窗口在 Windows 上显式开关圆角；其它平台沿用系统默认。 */
export function windowsFramelessRoundedCornersOption():
  | { roundedCorners: boolean }
  | Record<string, never> {
  if (process.platform !== 'win32') return {}
  return { roundedCorners: supportsWindowsRoundedCorners() }
}
