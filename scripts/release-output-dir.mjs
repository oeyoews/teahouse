import { readFileSync } from 'node:fs'
import { join } from 'node:path'

/** @param {string} [root] */
export function packageVersion(root = process.cwd()) {
  return JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).version
}

/** 相对项目根的 electron-builder 输出目录，例如 `release/2.2.0` */
export function releaseOutputRel(root = process.cwd()) {
  return join('release', packageVersion(root))
}

/** @param {string} [root] */
export function releaseOutputAbs(root = process.cwd()) {
  return join(root, releaseOutputRel(root))
}

if (process.argv[1]?.replace(/\\/g, '/').endsWith('scripts/release-output-dir.mjs')) {
  console.log(releaseOutputRel())
}