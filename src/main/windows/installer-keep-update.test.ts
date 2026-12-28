import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

describe('Windows 安装器自留更新包', () => {
  const script = readFileSync(join(process.cwd(), 'build/installer.nsh'), 'utf8')

  it('安装时把当前 nsis 安装器按规范名留到数据目录', () => {
    expect(script).toContain('!insertmacro keepWindowsUpdatePackage')
    expect(script).toContain(
      '$APPDATA\\茶话间\\data\\updates\\Teahouse-${VERSION}-win-$R8-setup.exe'
    )
    expect(script).toContain('kernel32::CopyFileW')
    expect(script).toContain('!ifdef APP_64')
    expect(script).toContain('StrCpy ${outVar} "x64"')
    expect(script).toContain('StrCpy ${outVar} "ia32"')
    expect(script).toContain('StrCpy ${outVar} "arm64"')
  })

  it('从自留目录再次安装时不覆盖正在运行的安装器', () => {
    expect(script).toContain('GetFullPathName $R7 "$EXEPATH"')
    expect(script).toContain('${if} $R7 != $R6')
  })

  it('卸载时删除本版本自留安装器', () => {
    expect(script).toContain('!insertmacro removeKeptWindowsUpdatePackage')
    expect(script).toContain('Delete "$R9"')
  })
})
