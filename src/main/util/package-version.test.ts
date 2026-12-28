import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { normalizePackageVersion, readWindowsPackageVersion } from './package-version'
import { readPeMachine, readPeProductVersion } from './pe-version'

describe('安装包版本核对', () => {
  it('把 2.2.0.0 这类包内版本收成三段', () => {
    expect(normalizePackageVersion('2.2.0.0')).toBe('2.2.0')
    expect(normalizePackageVersion(' 2.2.0\n')).toBe('2.2.0')
    expect(normalizePackageVersion('v2.2.0')).toBeNull()
  })

  it('拒绝非 PE 文件', () => {
    expect(readPeProductVersion(Buffer.from('not-pe'))).toBeNull()
    expect(readPeMachine(Buffer.from('not-pe'))).toBeNull()
  })

  it('x64 NSIS 安装器可用 32 位 PE 读出版本', async () => {
    const path = join(
      process.cwd(),
      'release/2.2.1/Teahouse-2.2.1-win-x64-setup.exe'
    )
    try {
      readFileSync(path)
    } catch {
      return // 本地无发布产物时跳过
    }
    const machine = readPeMachine(readFileSync(path))
    expect(machine).toBe(0x014c)
    await expect(readWindowsPackageVersion(path, 'x64')).resolves.toBe('2.2.1')
  })
})
