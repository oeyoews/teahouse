import { describe, expect, it } from 'vitest'
import { normalizeNotificationSound } from './notification-sound'

describe('normalizeNotificationSound', () => {
  it('显式关闭保持 none，缺失或旧配置默认 ready', () => {
    expect(normalizeNotificationSound('none')).toBe('none')
    expect(normalizeNotificationSound('attention')).toBe('attention')
    expect(normalizeNotificationSound('ready')).toBe('ready')
    expect(normalizeNotificationSound('success')).toBe('ready')
    expect(normalizeNotificationSound(undefined)).toBe('ready')
    expect(normalizeNotificationSound('drop')).toBe('ready')
    expect(normalizeNotificationSound('wechat')).toBe('ready')
    expect(normalizeNotificationSound('invalid')).toBe('ready')
  })
})