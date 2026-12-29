/** Electron 45 将屏幕采集上报为 display-capture；本应用只放行一次纯视频请求。 */
export function isDisplayCaptureVideoRequest(permission: string, mediaTypes: unknown): boolean {
  return (
    permission === 'display-capture' &&
    Array.isArray(mediaTypes) &&
    mediaTypes.length === 1 &&
    mediaTypes[0] === 'video'
  )
}
