// 应用已校验的更新包（决议 #324）：Windows NSIS 引导安装，Linux pkexec 授权安装。
import { spawn } from 'node:child_process'
import { chmod, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { ReleaseFormat } from './release-format'

/** `--updated` 走升级路径；非静默时由安装向导完成页拉起应用。 */
export const WINDOWS_UPDATE_INSTALL_ARGS = ['--updated'] as const

export function windowsUpdateInstallArgs(): string[] {
  return [...WINDOWS_UPDATE_INSTALL_ARGS]
}

export function linuxUpdateHelperScript(): string {
  return `#!/bin/sh
PID="$1"
DEB="$2"
APP="$3"
i=0
while kill -0 "$PID" 2>/dev/null; do
  i=$((i + 1))
  [ "$i" -gt 75 ] && break
  sleep 0.2
done
if command -v pkexec >/dev/null 2>&1; then
  pkexec dpkg -i "$DEB"
  status=$?
else
  status=1
fi
"$APP" >/dev/null 2>&1 &
exit "$status"
`
}

export async function launchWindowsUpdateInstall(packagePath: string): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    const child = spawn(packagePath, windowsUpdateInstallArgs(), {
      detached: true,
      stdio: 'ignore',
      windowsHide: false
    })
    child.once('error', reject)
    child.once('spawn', () => {
      child.unref()
      resolve()
    })
  })
}

export async function launchLinuxAuthorizedInstall(opts: {
  packagePath: string
  helperDir: string
  pid: number
  execPath: string
}): Promise<void> {
  const helperPath = join(opts.helperDir, 'apply-linux-update.sh')
  await writeFile(helperPath, linuxUpdateHelperScript(), { encoding: 'utf8', mode: 0o700 })
  await chmod(helperPath, 0o700)
  await new Promise<void>((resolve, reject) => {
    const child = spawn(
      helperPath,
      [String(opts.pid), opts.packagePath, opts.execPath],
      { detached: true, stdio: 'ignore' }
    )
    child.once('error', reject)
    child.once('spawn', () => {
      child.unref()
      resolve()
    })
  })
}

export function canApplyReleaseFormat(format: ReleaseFormat): boolean {
  return format === 'nsis' || format === 'deb'
}
