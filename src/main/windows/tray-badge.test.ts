import { describe, expect, it } from 'vitest'
import {
  createLinuxTrayAttentionIconDataURL,
  createUnreadOverlayIconDataURL,
  createUnreadTrayIconDataURL,
  trayUnreadToolTip,
  unreadBadgeText
} from './tray-badge'
import { TRAY_ICON_COLOR_RGBA_BASE64 } from './tray-icon'

function decodePng(dataURL: string): Buffer {
  const prefix = 'data:image/png;base64,'
  expect(dataURL.startsWith(prefix)).toBe(true)
  return Buffer.from(dataURL.slice(prefix.length), 'base64')
}

describe('tray unread badge', () => {
  it('格式化未读数字并封顶为 99+', () => {
    expect(unreadBadgeText(0)).toBe('')
    expect(unreadBadgeText(8)).toBe('8')
    expect(unreadBadgeText(42)).toBe('42')
    expect(unreadBadgeText(128)).toBe('99+')
    expect(trayUnreadToolTip(0)).toBe('茶话间')
    expect(trayUnreadToolTip(12)).toBe('茶话间（12 条未读）')
  })

  it('彩色托盘底图为叠卡新 logo（含茶青描边与角标绿点）', () => {
    const rgba = Buffer.from(TRAY_ICON_COLOR_RGBA_BASE64, 'base64')
    expect(rgba.length).toBe(32 * 32 * 4)
    let brandGreen = 0
    let paleCard = 0
    for (let y = 0; y < 32; y++) {
      for (let x = 0; x < 32; x++) {
        const o = (y * 32 + x) * 4
        if (rgba[o + 3] < 128) continue
        const r = rgba[o]
        const g = rgba[o + 1]
        const b = rgba[o + 2]
        if (g > 100 && r < 40 && b < 120) brandGreen++
        if (r > 220 && g > 240 && b > 220) paleCard++
      }
    }
    expect(brandGreen).toBeGreaterThan(8)
    expect(paleCard).toBeGreaterThan(40)
  })

  it('生成可解码的 PNG DataURL', () => {
    const tray = decodePng(createUnreadTrayIconDataURL(7))
    const overlay = decodePng(createUnreadOverlayIconDataURL(7))
    const linuxAttention = decodePng(createLinuxTrayAttentionIconDataURL())
    expect(tray.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a')
    expect(overlay.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a')
    expect(linuxAttention.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a')
    expect(tray.length).toBeGreaterThan(100)
    expect(overlay.length).toBeGreaterThan(80)
    expect(linuxAttention.length).toBeGreaterThan(100)
    expect(linuxAttention.equals(tray)).toBe(false)
  })
})
