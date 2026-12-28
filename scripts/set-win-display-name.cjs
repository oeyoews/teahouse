// electron-builder writes FileDescription/ProductName from ASCII productName after afterPack.
// Reset the Windows display strings afterwards so taskbar hover and Task Manager show 茶话间.
const { existsSync } = require('node:fs')
const { join } = require('node:path')
const { executeAppBuilder } = require('builder-util')

const WINDOWS_DISPLAY_NAME = '茶话间'

module.exports = async ({ appOutDir, packager }) => {
  const platform = packager?.platform?.name ?? process.platform
  if (platform !== 'windows' && platform !== 'win32') return

  const exeName = `${packager?.appInfo?.productFilename ?? 'Teahouse'}.exe`
  const exePath = join(appOutDir, exeName)
  if (!existsSync(exePath)) return

  await executeAppBuilder(
    [
      'rcedit',
      '--args',
      JSON.stringify([
        exePath,
        '--set-version-string',
        'FileDescription',
        WINDOWS_DISPLAY_NAME,
        '--set-version-string',
        'ProductName',
        WINDOWS_DISPLAY_NAME
      ])
    ],
    undefined,
    {},
    3
  )
}
