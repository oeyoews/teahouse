import { safeStorage } from 'electron'
import type { SystemCipher } from './store/assistant-credential'

async function decryptString(encrypted: Buffer): Promise<string> {
  for (;;) {
    const { result, shouldReEncrypt } = await safeStorage.decryptStringAsync(encrypted)
    if (!shouldReEncrypt) return result
  }
}

/** Electron 22 无法辨认 Linux 的 basic_text 后端；Linux 上由 AssistantConfig 走本地密钥。 */
export async function resolveSystemCipher(): Promise<SystemCipher | undefined> {
  if (process.platform === 'linux') return undefined
  try {
    if (!(await safeStorage.isAsyncEncryptionAvailable())) return undefined
    return {
      encryptString: (value) => safeStorage.encryptStringAsync(value),
      decryptString
    }
  } catch {
    return undefined
  }
}
