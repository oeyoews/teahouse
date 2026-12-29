/** Electron 32 起不再提供 File.path，本地路径由 preload 的 webUtils.getPathForFile 读取。 */
export function localFilePath(file: File): string {
  try {
    const path = window.pantry.getPathForFile(file)
    return typeof path === 'string' ? path : ''
  } catch {
    return ''
  }
}
