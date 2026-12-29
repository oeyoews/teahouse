import { net, protocol } from 'electron'
import { pathToFileURL } from 'node:url'
import { avatarHashFromUrl } from '../shared/avatar-url'
import { parseNwtAvatarUrl } from '../shared/nwt'

export const PANTRY_PROTOCOL_SCHEMES = [
  'pantry-img',
  'pantry-thumb',
  'pantry-sticker',
  'pantry-avatar',
  'pantry-nwt-image',
  'pantry-nwt-avatar'
] as const

export function pantryProtocolSchemes(): Electron.CustomScheme[] {
  return PANTRY_PROTOCOL_SCHEMES.map((scheme) => ({
    scheme,
    privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true }
  }))
}

function notFound(): Response {
  return new Response(null, { status: 404 })
}

async function fileResponse(filePath: string | null | undefined): Promise<Response> {
  if (!filePath) return notFound()
  return net.fetch(pathToFileURL(filePath).href)
}

function bufferResponse(data: Buffer | Uint8Array | null | undefined, mimeType?: string): Response {
  if (!data || data.byteLength === 0) return notFound()
  return new Response(data, {
    headers: mimeType ? { 'content-type': mimeType } : undefined
  })
}

function hostnameOf(requestUrl: string): string | null {
  try {
    return new URL(requestUrl).hostname || null
  } catch {
    return null
  }
}

export interface PantryProtocolHandlers {
  resolveInlineImage: (transferId: string) => Promise<string | null>
  resolveThumb: (transferId: string) => Promise<string | null>
  resolveSticker: (id: string) => string | null
  resolveAvatar: (hash: string) => Promise<string | null>
  resolveNwtImage: (id: string) => { mime: string; bytes: Buffer } | null
  resolveNwtAvatar: (
    uid: string,
    digest: string
  ) => Promise<{ mimeType: string; data: Buffer } | null>
}

/** 用 protocol.handle 提供受管图片；未命中一律 404，不开放任意本地路径。 */
export function registerPantryProtocols(handlers: PantryProtocolHandlers): void {
  protocol.handle('pantry-img', async (request) => {
    const transferId = hostnameOf(request.url)
    if (!transferId) return notFound()
    try {
      return fileResponse(await handlers.resolveInlineImage(transferId))
    } catch {
      return notFound()
    }
  })

  protocol.handle('pantry-thumb', async (request) => {
    const transferId = hostnameOf(request.url)
    if (!transferId) return notFound()
    try {
      return fileResponse(await handlers.resolveThumb(transferId))
    } catch {
      return notFound()
    }
  })

  protocol.handle('pantry-sticker', (request) => {
    const id = hostnameOf(request.url)
    if (!id) return notFound()
    try {
      return fileResponse(handlers.resolveSticker(id))
    } catch {
      return notFound()
    }
  })

  protocol.handle('pantry-avatar', async (request) => {
    const hash = avatarHashFromUrl(request.url)
    if (!hash) return notFound()
    try {
      return fileResponse(await handlers.resolveAvatar(hash))
    } catch {
      return notFound()
    }
  })

  protocol.handle('pantry-nwt-image', (request) => {
    const id = hostnameOf(request.url)
    if (!id) return notFound()
    const media = handlers.resolveNwtImage(id)
    return bufferResponse(media?.bytes, media?.mime)
  })

  protocol.handle('pantry-nwt-avatar', async (request) => {
    const photo = parseNwtAvatarUrl(request.url)
    if (!photo) return notFound()
    try {
      const result = await handlers.resolveNwtAvatar(photo.uid, photo.digest)
      return bufferResponse(result?.data, result?.mimeType)
    } catch {
      return notFound()
    }
  })
}
