import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto'
import {
  closeSync,
  constants,
  fstatSync,
  fsyncSync,
  mkdirSync,
  openSync,
  readFileSync,
  writeFileSync
} from 'node:fs'
import { join } from 'node:path'

export interface SystemCipher {
  encryptString(value: string): Promise<Buffer>
  decryptString(value: Buffer): Promise<string>
}

// 无前缀的是旧版 safeStorage 密文。按密文选择解密方式，系统钥匙串恢复后仍能读取本地凭据。
const localPrefix = 'local:v1:'
const nonceSize = 12
const tagSize = 16

/** 仅在首次保存密钥时创建。读取失败不覆盖原文件，以便用户恢复权限或从备份还原。 */
function localKey(root: string, create: boolean): Buffer {
  const file = join(root, 'assistant.key')
  const flags = constants.O_RDONLY | (constants.O_NOFOLLOW || 0) | (constants.O_NONBLOCK || 0)
  let fd: number
  try {
    fd = openSync(file, flags)
  } catch (error) {
    if (!create || (error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
    mkdirSync(root, { recursive: true, mode: 0o700 })
    const created = openSync(file, 'wx', 0o600)
    try {
      writeFileSync(created, randomBytes(32))
      fsyncSync(created)
    } finally {
      closeSync(created)
    }
    fd = openSync(file, flags)
  }
  try {
    const stat = fstatSync(fd)
    if (
      !stat.isFile() ||
      stat.nlink !== 1 ||
      stat.size !== 32 ||
      (process.platform !== 'win32' &&
        (stat.uid !== process.getuid?.() || (stat.mode & 0o077) !== 0))
    ) {
      throw new Error('storage')
    }
    return readFileSync(fd)
  } finally {
    closeSync(fd)
  }
}

export async function sealCredential(
  root: string,
  value: string,
  system?: SystemCipher
): Promise<string> {
  if (system) return (await system.encryptString(value)).toString('base64')
  const nonce = randomBytes(nonceSize)
  const cipher = createCipheriv('aes-256-gcm', localKey(root, true), nonce)
  const encrypted = Buffer.concat([cipher.update(value, 'utf8'), cipher.final()])
  return localPrefix + Buffer.concat([nonce, cipher.getAuthTag(), encrypted]).toString('base64')
}

function openLocalCredential(root: string, sealed: string): string {
  const encoded = sealed.slice(localPrefix.length)
  const raw = Buffer.from(encoded, 'base64')
  if (raw.length <= nonceSize + tagSize || raw.toString('base64') !== encoded)
    throw new Error('storage')
  const decipher = createDecipheriv(
    'aes-256-gcm',
    localKey(root, false),
    raw.subarray(0, nonceSize)
  )
  decipher.setAuthTag(raw.subarray(nonceSize, nonceSize + tagSize))
  return Buffer.concat([
    decipher.update(raw.subarray(nonceSize + tagSize)),
    decipher.final()
  ]).toString('utf8')
}

export async function openCredential(
  root: string,
  sealed: string,
  system?: SystemCipher
): Promise<string> {
  if (!sealed.startsWith(localPrefix)) {
    if (!system) throw new Error('storage')
    return system.decryptString(Buffer.from(sealed, 'base64'))
  }
  return openLocalCredential(root, sealed)
}
