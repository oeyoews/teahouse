import type { Configuration } from 'app-builder-lib'

const config: Configuration = {
  appId: 'com.pantry.app',
  productName: 'Teahouse',
  electronVersion: '45.8.2',
  npmRebuild: false,
  asar: true,
  asarUnpack: ['**/better_sqlite3.node'],
  directories: {
    // electron-builder 会展开 ${version}；与 scripts/release-output-dir.mjs 约定一致
    output: 'release/${version}'
  },
  files: ['out/main/**', 'out/preload/**', 'out/renderer/**', 'package.json'],
  publish: null,
  win: {
    icon: 'build/icons/pantry-logo-icon.ico',
    target: [{ target: 'nsis', arch: ['x64'] }]
  },
  nsis: {
    oneClick: false,
    perMachine: false,
    allowToChangeInstallationDirectory: true,
    deleteAppDataOnUninstall: false,
    artifactName: 'Teahouse-${version}-win-${arch}-setup.${ext}',
    shortcutName: '茶话间',
    uninstallDisplayName: '茶话间 ${version}',
    include: 'build/installer.nsh'
  },
  linux: {
    icon: 'build/icons/linux',
    maintainer: 'Teahouse Maintainers <teahouse-maintainers@example.invalid>',
    target: ['deb', 'AppImage'],
    category: 'Network',
    artifactName: 'Teahouse-${version}-${os}-${arch}.${ext}',
    desktop: {
      entry: {
        StartupWMClass: 'teahouse',
        Name: '茶话间'
      }
    }
  },
  deb: {
    compression: 'gz',
    depends: [
      'libgtk-3-0',
      'libnotify4',
      'libnss3',
      'libxss1',
      'libxtst6',
      'xdg-utils',
      'libatspi2.0-0',
      'libuuid1'
    ]
  },
  mac: {
    icon: 'build/icons/pantry-logo-icon.icns',
    target: ['dmg', 'zip'],
    artifactName: 'Teahouse-${version}-${os}-${arch}.${ext}',
    extendInfo: {
      CFBundleDisplayName: 'Teahouse',
      CFBundleName: 'Teahouse',
      NSLocalNetworkUsageDescription:
        'Teahouse uses your local network to find contacts and receive their messages, images and files.',
      NSAudioCaptureUsageDescription:
        'Teahouse uses screen capture for screenshots and local screen sharing.'
    },
    extraResources: [
      { from: 'build/mac/zh_CN.lproj', to: 'zh_CN.lproj' },
      { from: 'build/mac/zh-Hans.lproj', to: 'zh-Hans.lproj' }
    ]
  },
  extraResources: [
    { from: 'build/icons/window-icon.png', to: 'icons/pantry.png' },
    { from: 'LICENSE', to: 'LICENSE' },
    { from: 'build/licenses/navigation-icons.txt', to: 'licenses/navigation-icons.txt' },
    { from: 'build/licenses/markdown-it.txt', to: 'licenses/markdown-it.txt' }
  ],
  extraMetadata: {
    homepage: 'https://github.com/skyjt/teahouse'
  },
  afterPack: 'scripts/pack-nwt-runtime.cjs',
  afterSign: 'scripts/set-win-display-name.cjs'
}

export default config
