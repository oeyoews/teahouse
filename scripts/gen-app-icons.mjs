// 生成全套应用图标（决议 #64/#226）：叠卡标识光栅化为 1024x1024 RGBA 品牌位图母版，
// 再出 Windows .ico（BMP 格式，兼容 Win7）、macOS .icns、Linux 多尺寸 hicolor 与窗口图标。
// 改 logo：调整 layered-mark-raster / teahouse-layered-mark.svg 后运行 `node scripts/gen-app-icons.mjs`。
// 依赖：开发依赖 png2icons（纯 JS，零 native）。
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import png2icons from 'png2icons'
import { renderLayeredMark } from './layered-mark-raster.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const dir = join(root, 'build/icons')
const master = join(dir, 'pantry-logo-icon-master.png')
const png = join(dir, 'pantry-logo-icon.png')
const rendererPng = join(root, 'src/renderer/src/assets/brand/teahouse-app-icon.png')
const linuxDir = join(dir, 'linux')
const windowIcon = join(dir, 'window-icon.png')

const { png: masterPng } = renderLayeredMark(1024, { mono: false })
writeFileSync(master, masterPng)
const input = masterPng

const signature = input.subarray(0, 8).toString('hex')
const width = input.readUInt32BE(16)
const height = input.readUInt32BE(20)
const bitDepth = input[24]
const colorType = input[25]
if (
  signature !== '89504e470d0a1a0a' ||
  width !== 1024 ||
  height !== 1024 ||
  bitDepth !== 8 ||
  colorType !== 6
) {
  throw new Error(
    `图标母版必须是 1024x1024、8-bit RGBA PNG，当前为 ${width}x${height} bitDepth=${bitDepth} colorType=${colorType}`
  )
}
writeFileSync(png, input)

// Win7 对 PNG 压缩的 ico 大图支持不稳，用 BMP（usePNG=false）
writeFileSync(
  join(dir, 'pantry-logo-icon.ico'),
  png2icons.createICO(input, png2icons.BICUBIC, 0, false)
)
writeFileSync(join(dir, 'pantry-logo-icon.icns'), png2icons.createICNS(input, png2icons.BICUBIC, 0))
console.log('已生成 pantry-logo-icon.png(1024) / .ico / .icns')

// renderer 最大展示位为 92px；256px 保留高 DPI 余量，同时避免每个窗口解码 512px 位图。
writeFileSync(rendererPng, renderLayeredMark(256, { mono: false }).png)
console.log('已生成 renderer 品牌图 teahouse-app-icon.png(256)')

mkdirSync(linuxDir, { recursive: true })
const SIZES = [16, 24, 32, 48, 64, 96, 128, 256, 512]
for (const size of SIZES) {
  const out = join(linuxDir, `${size}x${size}.png`)
  writeFileSync(out, renderLayeredMark(size, { mono: false }).png)
  console.log(`已生成 ${out}`)
}
writeFileSync(windowIcon, renderLayeredMark(256, { mono: false }).png)
console.log(`已生成 ${windowIcon}`)