// 生成托盘图标（32x32）并直接写入 src/main/windows/tray-icon.ts —— 内嵌 base64，
// 不走文件路径，开发/打包/asar 场景行为一致。改图标：调整 layered-mark-raster / SVG 后重新运行。
// 两个版本（叠卡新 logo，与 build/icons/teahouse-layered-mark.svg / pantry-logo-mono.svg 一致）：
//   mono  —— macOS 菜单栏 template（描边 + 实心点）
//   color —— Windows / Linux 彩色叠卡
// 用法：node scripts/gen-tray-icon.mjs
import { writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { renderLayeredMark } from './layered-mark-raster.mjs'

const SIZE = 32

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const outFile = join(root, 'src/main/windows/tray-icon.ts')

const mono = renderLayeredMark(SIZE, { mono: true })
// 模板图按 alpha 着色；轮廓缩小后必须保留实心像素，否则浅色菜单栏上会发虚。
let opaquePixels = 0
for (let i = 3; i < mono.rgba.length; i += 4) {
  if (mono.rgba[i] >= 48) opaquePixels++
}
if (opaquePixels < SIZE * SIZE * 0.08) {
  throw new Error('macOS 托盘图标轮廓过细：缩小后缺少足够的不透明像素')
}
const color = renderLayeredMark(SIZE, { mono: false })
const monoUrl = `data:image/png;base64,${mono.png.toString('base64')}`
const colorUrl = `data:image/png;base64,${color.png.toString('base64')}`
const colorRgba = color.rgba.toString('base64')

writeFileSync(
  outFile,
  `// 托盘图标（32x32，叠卡新 logo）。由 scripts/gen-tray-icon.mjs 光栅化 teahouse-layered-mark 后内嵌。
// 与 build/icons/teahouse-layered-mark.svg、pantry-logo-mono.svg 同色值；安装包与桌面图标同源叠卡位图。
// 开发/打包/asar 场景行为一致。改造型：改 SVG / layered-mark-raster 后重新生成，不要手改本文件。
/** macOS 菜单栏单色 template（按 alpha 自动着色） */
export const TRAY_ICON_MONO_DATAURL =
  '${monoUrl}'
/** Windows / Linux 彩色填充版 */
export const TRAY_ICON_COLOR_DATAURL =
  '${colorUrl}'
/** Windows / Linux 未读闪烁帧叠角标用的 32x32 RGBA 底图 */
export const TRAY_ICON_COLOR_RGBA_BASE64 =
  '${colorRgba}'
`
)
console.log(`已写入 ${outFile}`)