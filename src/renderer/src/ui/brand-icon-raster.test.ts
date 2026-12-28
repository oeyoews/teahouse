import { readFileSync } from 'node:fs'
import { inflateSync } from 'node:zlib'
import { describe, expect, it } from 'vitest'
import { renderLayeredMark } from '../../../../scripts/layered-mark-raster.mjs'

function readPngHeader(path: URL): {
  width: number
  height: number
  bitDepth: number
  colorType: number
} {
  const png = readFileSync(path)
  expect(png.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a')
  return {
    width: png.readUInt32BE(16),
    height: png.readUInt32BE(20),
    bitDepth: png[24],
    colorType: png[25]
  }
}

const componentText = readFileSync(
  new URL('../components/PantryBrandLogo.vue', import.meta.url),
  'utf8'
)
const appScriptText = readFileSync(
  new URL('../../../../scripts/gen-app-icons.mjs', import.meta.url),
  'utf8'
)
const trayScriptText = readFileSync(
  new URL('../../../../scripts/gen-tray-icon.mjs', import.meta.url),
  'utf8'
)
const readmeText = readFileSync(new URL('../../../../README.md', import.meta.url), 'utf8')

function decodePngRgba(png: Buffer): { width: number; height: number; rgba: Buffer } {
  expect(png.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a')
  let offset = 8
  let width = 0
  let height = 0
  let colorType = 0
  const idats: Buffer[] = []
  while (offset < png.length) {
    const length = png.readUInt32BE(offset)
    const type = png.subarray(offset + 4, offset + 8).toString('ascii')
    const data = png.subarray(offset + 8, offset + 8 + length)
    if (type === 'IHDR') {
      width = data.readUInt32BE(0)
      height = data.readUInt32BE(4)
      colorType = data[9]
    } else if (type === 'IDAT') {
      idats.push(data)
    } else if (type === 'IEND') {
      break
    }
    offset += 12 + length
  }
  expect(colorType).toBe(6)
  const raw = inflateSync(Buffer.concat(idats))
  const bpp = 4
  const stride = width * bpp
  const rgba = Buffer.alloc(width * height * 4)
  let src = 0
  const prev = Buffer.alloc(stride)
  const cur = Buffer.alloc(stride)
  const paeth = (a: number, b: number, c: number): number => {
    const p = a + b - c
    const pa = Math.abs(p - a)
    const pb = Math.abs(p - b)
    const pc = Math.abs(p - c)
    return pa <= pb && pa <= pc ? a : pb <= pc ? b : c
  }
  for (let y = 0; y < height; y++) {
    const filter = raw[src++]
    raw.copy(cur, 0, src, src + stride)
    src += stride
    for (let i = 0; i < stride; i++) {
      const x = cur[i]
      const a = i >= bpp ? cur[i - bpp] : 0
      const b = prev[i]
      const c = i >= bpp ? prev[i - bpp] : 0
      let value = x
      if (filter === 1) value = (x + a) & 255
      else if (filter === 2) value = (x + b) & 255
      else if (filter === 3) value = (x + Math.floor((a + b) / 2)) & 255
      else if (filter === 4) value = (x + paeth(a, b, c)) & 255
      cur[i] = value
    }
    cur.copy(rgba, y * stride)
    cur.copy(prev)
  }
  return { width, height, rgba }
}

function maxEdgeFade(rgba: Buffer, width: number, height: number): number {
  const alphaAt = (x: number, y: number): number => rgba[(y * width + x) * 4 + 3]
  const fadeWidth = (values: number[]): number => {
    let start = -1
    let end = -1
    for (let i = 0; i < values.length; i++) {
      if (values[i] > 8) {
        if (start < 0) start = i
        end = i
      }
    }
    if (start < 0) return 0
    let left = 0
    for (let i = start; i < values.length && values[i] < 247; i++) left++
    let right = 0
    for (let i = end; i >= 0 && values[i] < 247; i--) right++
    return Math.max(left, right)
  }
  const row = height >> 1
  const col = Math.floor(width * 0.72)
  const rowAlpha = Array.from({ length: width }, (_, x) => alphaAt(x, row))
  const colAlpha = Array.from({ length: height }, (_, y) => alphaAt(col, y))
  return Math.max(fadeWidth(rowAlpha), fadeWidth(colAlpha))
}

describe('品牌位图图标链路', () => {
  it('应用母版与渲染层资源均为方形 RGBA PNG', () => {
    expect(
      readPngHeader(new URL('../../../../build/icons/pantry-logo-icon-master.png', import.meta.url))
    ).toEqual({
      width: 1024,
      height: 1024,
      bitDepth: 8,
      colorType: 6
    })
    expect(
      readPngHeader(new URL('../assets/brand/teahouse-app-icon.png', import.meta.url))
    ).toEqual({
      width: 256,
      height: 256,
      bitDepth: 8,
      colorType: 6
    })
  })

  it('界面彩色品牌位和 README 统一使用新位图', () => {
    expect(componentText).toContain('teahouse-app-icon.png?url')
    expect(componentText).not.toContain('pantry-mark.svg?url')
    expect(readmeText).toContain('build/icons/pantry-logo-icon.png')
    expect(readmeText).not.toContain('build/icons/pantry-logo-icon.svg')
  })

  it('安装包图标用位图母版，托盘用叠卡新 logo', () => {
    expect(appScriptText).toContain('renderLayeredMark(1024')
    expect(appScriptText).toContain('teahouse-app-icon.png')
    expect(appScriptText).toContain('renderLayeredMark(256')
    expect(appScriptText).not.toContain("pantry-logo-icon.svg')")
    expect(trayScriptText).toContain('teahouse-layered-mark')
    expect(trayScriptText).toContain('renderLayeredMark')
    expect(trayScriptText).not.toContain('pantry-logo-icon.png')
  })

  it('大尺寸品牌位图边缘过渡保持在约 1px 抗锯齿范围', () => {
    for (const size of [256, 1024]) {
      const { rgba } = renderLayeredMark(size, { mono: false })
      expect(maxEdgeFade(rgba, size, size)).toBeLessThanOrEqual(4)
    }
    const master = decodePngRgba(
      readFileSync(new URL('../../../../build/icons/pantry-logo-icon-master.png', import.meta.url))
    )
    const renderer = decodePngRgba(
      readFileSync(new URL('../assets/brand/teahouse-app-icon.png', import.meta.url))
    )
    expect(maxEdgeFade(master.rgba, master.width, master.height)).toBeLessThanOrEqual(4)
    expect(maxEdgeFade(renderer.rgba, renderer.width, renderer.height)).toBeLessThanOrEqual(4)
  })

  it('单色托盘光栅保留叠卡描边', () => {
    const { rgba } = renderLayeredMark(32, { mono: true })
    let opaque = 0
    for (let i = 3; i < rgba.length; i += 4) {
      if (rgba[i] >= 48) opaque++
    }
    expect(opaque).toBeGreaterThan(32 * 32 * 0.08)
  })
})
