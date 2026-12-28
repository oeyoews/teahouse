// 读取 Windows PE 的 ProductVersion / FileVersion，供更新包核对包内版本（决议 #324）。
// 只解析 VERSIONINFO 资源，不执行安装器。

const RT_VERSION = 16
const VS_FFI_SIGNATURE = 0xfeef04bd

interface Section {
  virtualAddress: number
  virtualSize: number
  rawPointer: number
  rawSize: number
}

function u16(buf: Buffer, offset: number): number | null {
  if (offset < 0 || offset + 2 > buf.length) return null
  return buf.readUInt16LE(offset)
}

function u32(buf: Buffer, offset: number): number | null {
  if (offset < 0 || offset + 4 > buf.length) return null
  return buf.readUInt32LE(offset)
}

function readSections(buf: Buffer, peOffset: number): Section[] | null {
  const sectionCount = u16(buf, peOffset + 6)
  const optionalSize = u16(buf, peOffset + 20)
  if (sectionCount === null || optionalSize === null || sectionCount <= 0 || sectionCount > 96) {
    return null
  }
  const table = peOffset + 24 + optionalSize
  const sections: Section[] = []
  for (let i = 0; i < sectionCount; i++) {
    const offset = table + i * 40
    const virtualSize = u32(buf, offset + 8)
    const virtualAddress = u32(buf, offset + 12)
    const rawSize = u32(buf, offset + 16)
    const rawPointer = u32(buf, offset + 20)
    if (
      virtualSize === null ||
      virtualAddress === null ||
      rawSize === null ||
      rawPointer === null
    ) {
      return null
    }
    sections.push({ virtualAddress, virtualSize, rawPointer, rawSize })
  }
  return sections
}

function rvaToOffset(sections: Section[], rva: number): number | null {
  for (const section of sections) {
    const size = Math.max(section.virtualSize, section.rawSize)
    if (rva >= section.virtualAddress && rva < section.virtualAddress + size) {
      return section.rawPointer + (rva - section.virtualAddress)
    }
  }
  return null
}

function resourceDirEntries(
  buf: Buffer,
  dirOffset: number
): Array<{ id: number; offset: number; subdirectory: boolean }> | null {
  const named = u16(buf, dirOffset + 12)
  const ids = u16(buf, dirOffset + 14)
  if (named === null || ids === null) return null
  const count = named + ids
  if (count > 4096) return null
  const entries: Array<{ id: number; offset: number; subdirectory: boolean }> = []
  for (let i = 0; i < count; i++) {
    const entry = dirOffset + 16 + i * 8
    const name = u32(buf, entry)
    const data = u32(buf, entry + 4)
    if (name === null || data === null) return null
    if ((name & 0x80000000) !== 0) continue
    entries.push({
      id: name,
      offset: data & 0x7fffffff,
      subdirectory: (data & 0x80000000) !== 0
    })
  }
  return entries
}

function findVersionDataOffset(buf: Buffer, resourceOffset: number): number | null {
  const types = resourceDirEntries(buf, resourceOffset)
  const version = types?.find((entry) => entry.id === RT_VERSION && entry.subdirectory)
  if (!version) return null
  const names = resourceDirEntries(buf, resourceOffset + version.offset)
  const firstName = names?.find((entry) => entry.subdirectory) ?? names?.[0]
  if (!firstName) return null
  let dataOffset = firstName.offset
  if (firstName.subdirectory) {
    const langs = resourceDirEntries(buf, resourceOffset + firstName.offset)
    const firstLang = langs?.[0]
    if (!firstLang || firstLang.subdirectory) return null
    dataOffset = firstLang.offset
  }
  const dataRva = u32(buf, resourceOffset + dataOffset)
  return dataRva
}

function dottedVersion(ms: number, ls: number): string {
  return `${(ms >>> 16) & 0xffff}.${ms & 0xffff}.${(ls >>> 16) & 0xffff}`
}

/** 从 PE 缓冲区读取 ProductVersion；缺失时回退 FileVersion。失败返回 null。 */
export function readPeProductVersion(buf: Buffer): string | null {
  if (buf.length < 0x40 || buf.toString('ascii', 0, 2) !== 'MZ') return null
  const peOffset = u32(buf, 0x3c)
  if (peOffset === null || peOffset + 24 > buf.length) return null
  if (buf.toString('ascii', peOffset, peOffset + 4) !== 'PE\0\0') return null
  const optionalSize = u16(buf, peOffset + 20)
  const magic = u16(buf, peOffset + 24)
  if (optionalSize === null || magic === null) return null
  const dataDirOffset = magic === 0x20b ? peOffset + 24 + 112 : magic === 0x10b ? peOffset + 24 + 96 : -1
  if (dataDirOffset < 0) return null
  const resourceRva = u32(buf, dataDirOffset + 16)
  const resourceSize = u32(buf, dataDirOffset + 20)
  if (!resourceRva || !resourceSize) return null
  const sections = readSections(buf, peOffset)
  if (!sections) return null
  const resourceOffset = rvaToOffset(sections, resourceRva)
  if (resourceOffset === null) return null
  const versionRva = findVersionDataOffset(buf, resourceOffset)
  if (versionRva === null) return null
  const versionOffset = rvaToOffset(sections, versionRva)
  if (versionOffset === null) return null
  const valueLength = u16(buf, versionOffset + 2)
  if (valueLength === null || valueLength < 52) return null
  let cursor = versionOffset + 6
  const key = 'VS_VERSION_INFO'
  for (let i = 0; i < key.length; i++) {
    const ch = u16(buf, cursor)
    if (ch !== key.charCodeAt(i)) return null
    cursor += 2
  }
  cursor += 2
  cursor = (cursor + 3) & ~3
  const signature = u32(buf, cursor)
  if (signature !== VS_FFI_SIGNATURE) return null
  const fileMs = u32(buf, cursor + 8)
  const fileLs = u32(buf, cursor + 12)
  const productMs = u32(buf, cursor + 16)
  const productLs = u32(buf, cursor + 20)
  if (fileMs === null || fileLs === null || productMs === null || productLs === null) return null
  const product = dottedVersion(productMs, productLs)
  if (product !== '0.0.0') return product
  return dottedVersion(fileMs, fileLs)
}

export function readPeMachine(buf: Buffer): number | null {
  if (buf.length < 0x40 || buf.toString('ascii', 0, 2) !== 'MZ') return null
  const peOffset = u32(buf, 0x3c)
  if (peOffset === null || peOffset + 6 > buf.length) return null
  if (buf.toString('ascii', peOffset, peOffset + 4) !== 'PE\0\0') return null
  return u16(buf, peOffset + 4)
}
