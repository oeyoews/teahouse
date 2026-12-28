// electron-builder writes FileDescription/ProductName from ASCII productName after afterPack.
// Reset the Windows display strings afterwards so taskbar hover and Task Manager show 茶话间.
const { existsSync } = require('node:fs')
const { join } = require('node:path')
const { editWindowsResources } = require('app-builder-lib/out/util/resEdit')

const WINDOWS_DISPLAY_NAME = '茶话间'

module.exports = async ({ appOutDir, packager }) => {
  const platform = packager?.platform?.name ?? process.platform
  if (platform !== 'windows' && platform !== 'win32') return

  const appInfo = packager?.appInfo
  const exeName = `${appInfo?.productFilename ?? 'Teahouse'}.exe`
  const exePath = join(appOutDir, exeName)
  if (!existsSync(exePath)) return

  await editWindowsResources({
    file: exePath,
    versionStrings: {
      FileDescription: WINDOWS_DISPLAY_NAME,
      ProductName: WINDOWS_DISPLAY_NAME
    },
    fileVersion: appInfo.shortVersion || appInfo.buildVersion,
    productVersion: appInfo.shortVersionWindows || appInfo.getVersionInWeirdWindowsForm()
  })
}