// 叠卡品牌标识矢量光栅化（与 build/icons/teahouse-layered-mark.svg 同色值 / 几何）
import { deflateSync } from 'node:zlib'

export const MARK_VIEW = 20
export const MARK_BACK = { x: 2.5, y: 6, w: 12, h: 12, r: 2.5 }
export const MARK_FRONT = { x: 5.5, y: 3, w: 12, h: 12, r: 2.5 }
export const MARK_DOT = { cx: 14.5, cy: 6.5, r: 2 }
/** 大尺寸应用图标外圈留白（相对 1024）；略大于早年 48，避免任务栏圆角裁切描边。托盘 32px 仍为 0 */
const INSET_NUMERATOR = 56
const INSET_DENOMINATOR = 1024

export function layeredMarkInsetPx(size) {
  if (size <= 32) return 0
  return Math.round((size * INSET_NUMERATOR) / INSET_DENOMINATOR)
}

export function layeredMarkSvgTransform(canvasSize) {
  const inset = layeredMarkInsetPx(canvasSize) || 0
  const inner = canvasSize - inset * 2
  const scale = inner / MARK_VIEW
  return { inset, scale, transform: `translate(${inset} ${inset}) scale(${scale})` }
}

/** 整幅 20×20 viewBox 映射（>32 与托盘同源几何，仅多一圈 canvas inset） */
function pixelToMark(px, py, size, inset) {
  const inner = size - inset * 2
  return {
    vx: ((px + 0.5 - inset) / inner) * MARK_VIEW,
    vy: ((py + 0.5 - inset) / inner) * MARK_VIEW
  }
}

/** 抗锯齿带宽（输出像素）。SDF 在 20×20 viewBox 中计算，覆盖前先乘到像素。 */
const AA_PX = 1.25
const PNG_SIGNATURE = '89504e470d0a1a0a'

function clamp(v, min = 0, max = 1) {
  return Math.max(min, Math.min(max, v))
}

function fillAlpha(distancePx) {
  return clamp(0.5 - distancePx / AA_PX)
}

function markScale(size, inset) {
  return (size - inset * 2) / MARK_VIEW
}

function roundedRectSdf(px, py, x, y, w, h, r) {
  const qx = Math.abs(px - (x + w / 2)) - w / 2 + r
  const qy = Math.abs(py - (y + h / 2)) - h / 2 + r
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r
}

function circleSdf(px, py, cx, cy, radius) {
  return Math.hypot(px - cx, py - cy) - radius
}

function paintOver(rgba, size, x, y, color, alpha) {
  if (x < 0 || y < 0 || x >= size || y >= size || alpha <= 0) return
  const o = (y * size + x) * 4
  const dstA = rgba[o + 3] / 255
  const srcA = alpha / 255
  const outA = srcA + dstA * (1 - srcA)
  if (outA <= 0) return
  rgba[o] = Math.round((color[0] * srcA + rgba[o] * dstA * (1 - srcA)) / outA)
  rgba[o + 1] = Math.round((color[1] * srcA + rgba[o + 1] * dstA * (1 - srcA)) / outA)
  rgba[o + 2] = Math.round((color[2] * srcA + rgba[o + 2] * dstA * (1 - srcA)) / outA)
  rgba[o + 3] = Math.round(outA * 255)
}

function stampRoundedRect(rgba, size, inset, rect, fill, stroke, strokeWidth) {
  const scale = markScale(size, inset)
  const strokePx = strokeWidth * scale
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      const { vx, vy } = pixelToMark(px, py, size, inset)
      const sdfPx = roundedRectSdf(vx, vy, rect.x, rect.y, rect.w, rect.h, rect.r) * scale
      if (stroke) {
        const strokeA = fillAlpha(Math.abs(sdfPx) - strokePx / 2)
        if (strokeA > 0) {
          paintOver(rgba, size, px, py, stroke, Math.round(strokeA * 255))
        }
      }
      if (fill) {
        const fillA = fillAlpha(sdfPx)
        if (fillA > 0) {
          paintOver(rgba, size, px, py, fill, Math.round(fillA * 255))
        }
      }
    }
  }
}

function stampDot(rgba, size, inset, fill) {
  const scale = markScale(size, inset)
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      const { vx, vy } = pixelToMark(px, py, size, inset)
      const sdfPx = circleSdf(vx, vy, MARK_DOT.cx, MARK_DOT.cy, MARK_DOT.r) * scale
      const fillA = fillAlpha(sdfPx)
      if (fillA > 0) {
        paintOver(rgba, size, px, py, fill, Math.round(fillA * 255))
      }
    }
  }
}

function encodePngRgba(rgba, size) {
  const raw = Buffer.alloc(size * (1 + size * 4))
  for (let y = 0; y < size; y++) {
    raw[y * (1 + size * 4)] = 0
    rgba.copy(raw, y * (1 + size * 4) + 1, y * size * 4, (y + 1) * size * 4)
  }
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(size, 0)
  ihdr.writeUInt32BE(size, 4)
  ihdr[8] = 8
  ihdr[9] = 6
  const crc32 = (buf) => {
    let c = 0xffffffff
    for (const b of buf) {
      c ^= b
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    }
    return (c ^ 0xffffffff) >>> 0
  }
  const pngChunk = (type, data) => {
    const out = Buffer.alloc(12 + data.length)
    out.writeUInt32BE(data.length, 0)
    out.write(type, 4, 4, 'ascii')
    data.copy(out, 8)
    out.writeUInt32BE(crc32(out.subarray(4, 8 + data.length)), 8 + data.length)
    return out
  }
  return Buffer.concat([
    Buffer.from(PNG_SIGNATURE, 'hex'),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', deflateSync(raw)),
    pngChunk('IEND', Buffer.alloc(0))
  ])
}

/** @returns {{ png: Buffer, rgba: Buffer }} */
export function renderLayeredMark(size, { mono = false, insetPx } = {}) {
  const inset = insetPx ?? layeredMarkInsetPx(size)
  const rgba = Buffer.alloc(size * size * 4)
  const black = [0, 0, 0]

  if (mono) {
    stampRoundedRect(rgba, size, inset, MARK_BACK, null, black, 2)
    stampRoundedRect(rgba, size, inset, MARK_FRONT, null, black, 2.2)
    stampDot(rgba, size, inset, black)
  } else {
    stampRoundedRect(
      rgba,
      size,
      inset,
      MARK_BACK,
      [0xfa, 0xfa, 0xf9],
      [0xd6, 0xd3, 0xd1],
      2
    )
    stampRoundedRect(
      rgba,
      size,
      inset,
      MARK_FRONT,
      [0xe5, 0xf5, 0xef],
      [0x08, 0x74, 0x5e],
      2.2
    )
    stampDot(rgba, size, inset, [0x08, 0x74, 0x5e])
  }

  return { png: encodePngRgba(rgba, size), rgba }
}