// 生成 Linux 桌面多尺寸图标（决议 #58）：从叠卡标识光栅化各 hicolor 尺寸。
// electron-builder linux.icon 指向 build/icons/linux 目录后会按文件名装入
// /usr/share/icons/hicolor/<N>x<N>/apps/，DDE / GNOME 开始菜单按主题取用。
// 产物提交仓库；`gen-app-icons.mjs` 已链式生成全套尺寸，本脚本供单独重刷 Linux 资源。
// 用法：node scripts/gen-linux-icons.mjs
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { renderLayeredMark } from './layered-mark-raster.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const outDir = join(root, 'build/icons/linux')
mkdirSync(outDir, { recursive: true })

const SIZES = [16, 24, 32, 48, 64, 96, 128, 256, 512]
for (const size of SIZES) {
  const out = join(outDir, `${size}x${size}.png`)
  writeFileSync(out, renderLayeredMark(size, { mono: false }).png)
  console.log(`已生成 ${out}`)
}

// 窗口图标（extraResources → resources/icons/pantry.png）必须是独立物理文件：
// 若与 hicolor 的 256x256.png 同一 inode，electron-builder 的硬链接优化会让 deb
// 归档出现跨 /usr 与 /opt 的硬链接条目，UOS 深度安装器解包直接失败（决议 #60）。
const windowIcon = join(root, 'build/icons/window-icon.png')
writeFileSync(windowIcon, renderLayeredMark(256, { mono: false }).png)
console.log(`已生成 ${windowIcon}`)