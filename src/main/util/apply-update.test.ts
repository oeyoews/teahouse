import { describe, expect, it } from 'vitest'
import {
  canApplyReleaseFormat,
  linuxUpdateHelperScript,
  windowsUpdateInstallArgs
} from './apply-update'

describe('Windows 安装参数', () => {
  it('Windows 使用 NSIS 升级安装（显示向导，由完成页拉起应用）', () => {
    expect(windowsUpdateInstallArgs()).toEqual(['--updated'])
  })

  it('Linux 助手等待进程退出后经 pkexec 安装并重新拉起', () => {
    const script = linuxUpdateHelperScript()
    expect(script).toContain('pkexec dpkg -i "$DEB"')
    expect(script).toContain('kill -0 "$PID"')
    expect(script).toContain('"$APP"')
  })

  it('只有安装版可以应用更新', () => {
    expect(canApplyReleaseFormat('nsis')).toBe(true)
    expect(canApplyReleaseFormat('deb')).toBe(true)
    expect(canApplyReleaseFormat('portable')).toBe(false)
    expect(canApplyReleaseFormat('appimage')).toBe(false)
    expect(canApplyReleaseFormat('dev')).toBe(false)
  })
})
