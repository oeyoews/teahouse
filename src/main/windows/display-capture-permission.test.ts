import { describe, expect, it } from 'vitest'
import { isDisplayCaptureVideoRequest } from './display-capture-permission'

describe('屏幕采集权限', () => {
  it('只接受 display-capture 的纯视频请求', () => {
    expect(isDisplayCaptureVideoRequest('display-capture', ['video'])).toBe(true)
  })

  it('拒绝旧的 media 空类型、摄像头和带音频的采集', () => {
    expect(isDisplayCaptureVideoRequest('media', [])).toBe(false)
    expect(isDisplayCaptureVideoRequest('media', ['video'])).toBe(false)
    expect(isDisplayCaptureVideoRequest('display-capture', [])).toBe(false)
    expect(isDisplayCaptureVideoRequest('display-capture', ['audio'])).toBe(false)
    expect(isDisplayCaptureVideoRequest('display-capture', ['video', 'audio'])).toBe(false)
    expect(isDisplayCaptureVideoRequest('display-capture', undefined)).toBe(false)
  })
})
