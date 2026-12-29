import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  supportsWindowsRoundedCorners,
  windowsBuildNumber,
  windowsFramelessRoundedCornersOption
} from './windows-rounded-corners'

const osMock = vi.hoisted(() => ({
  release: '10.0.19045'
}))

vi.mock('node:os', async (importOriginal) => {
  const actual = await importOriginal<typeof import('node:os')>()
  return {
    ...actual,
    release: () => osMock.release
  }
})

const originalPlatform = process.platform

function setPlatform(platform: NodeJS.Platform): void {
  Object.defineProperty(process, 'platform', { configurable: true, value: platform })
}

afterEach(() => setPlatform(originalPlatform))

describe('Windows 窗口圆角', () => {
  it('从系统版本字符串读取内部版本号', () => {
    expect(windowsBuildNumber('10.0.19045')).toBe(19045)
    expect(windowsBuildNumber('10.0.22000')).toBe(22000)
    expect(windowsBuildNumber('10.0.26300')).toBe(26300)
    expect(windowsBuildNumber('invalid')).toBe(0)
  })

  it('仅 Windows 11 及以上开启圆角', () => {
    expect(supportsWindowsRoundedCorners('win32', '10.0.19045')).toBe(false)
    expect(supportsWindowsRoundedCorners('win32', '10.0.21999')).toBe(false)
    expect(supportsWindowsRoundedCorners('win32', '10.0.22000')).toBe(true)
    expect(supportsWindowsRoundedCorners('win32', '10.0.26300')).toBe(true)
    expect(supportsWindowsRoundedCorners('darwin', '10.0.26300')).toBe(false)
    expect(supportsWindowsRoundedCorners('linux', '10.0.26300')).toBe(false)
  })

  it('Linux 关闭系统圆角，macOS 不改写 roundedCorners 选项', () => {
    setPlatform('linux')
    expect(windowsFramelessRoundedCornersOption()).toEqual({ roundedCorners: false })
    setPlatform('darwin')
    expect(windowsFramelessRoundedCornersOption()).toEqual({})
  })

  it('Windows 无边框窗口按系统版本开关圆角', () => {
    setPlatform('win32')
    osMock.release = '10.0.19045'
    expect(windowsFramelessRoundedCornersOption()).toEqual({ roundedCorners: false })
    osMock.release = '10.0.22000'
    expect(windowsFramelessRoundedCornersOption()).toEqual({ roundedCorners: true })
  })
})
