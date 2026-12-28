// 读取更新安装包内版本号（决议 #324）：Windows PE ProductVersion，Linux deb Version。
import { execFile } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import { promisify } from 'node:util'
import type { Platform, RuntimeArch } from '../../shared/protocol'
import { readPeMachine, readPeProductVersion } from './pe-version'

const execFileAsync = promisify(execFile)

const PE_MACHINE: Record<RuntimeArch, number | undefined> = {
  ia32: 0x014c,
  x64: 0x8664,
  arm64: 0xaa64
}

export function normalizePackageVersion(raw: string): string | null {
  const match = raw.trim().match(/^(\d+\.\d+\.\d+)/)
  return match?.[1] ?? null
}

function peMachineMatchesPackageArch(machine: number | null, arch: RuntimeArch): boolean {
  const expected = PE_MACHINE[arch]
  if (machine === null || expected === undefined) return false
  if (machine === expected) return true
  // NSIS setup.exe 本体多为 32 位 PE；目标架构以包名 Teahouse-*-win-<arch>-setup.exe 为准（决议 #324）。
  return machine === PE_MACHINE.ia32 && (arch === 'x64' || arch === 'arm64')
}

export async function readWindowsPackageVersion(path: string, arch: RuntimeArch): Promise<string | null> {
  const buf = await readFile(path)
  const machine = readPeMachine(buf)
  if (!peMachineMatchesPackageArch(machine, arch)) return null
  const version = readPeProductVersion(buf)
  return version ? normalizePackageVersion(version) : null
}

export async function readLinuxPackageVersion(path: string): Promise<string | null> {
  try {
    const { stdout } = await execFileAsync('dpkg-deb', ['-f', path, 'Version'], {
      timeout: 10_000,
      windowsHide: true
    })
    return normalizePackageVersion(String(stdout))
  } catch {
    return null
  }
}

export async function readUpdatePackageVersion(
  path: string,
  platform: Platform,
  arch: RuntimeArch
): Promise<string | null> {
  if (platform === 'win') return readWindowsPackageVersion(path, arch)
  if (platform === 'linux') return readLinuxPackageVersion(path)
  return null
}
