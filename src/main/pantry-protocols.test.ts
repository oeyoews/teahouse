import { beforeEach, describe, expect, it, vi } from 'vitest'

const protocolMock = vi.hoisted(() => ({
  handle: vi.fn()
}))
const netMock = vi.hoisted(() => ({
  fetch: vi.fn(async (url: string) => new Response(url, { status: 200 }))
}))

vi.mock('electron', () => ({
  protocol: protocolMock,
  net: netMock
}))

import { pantryProtocolSchemes, registerPantryProtocols } from './pantry-protocols'

describe('受管图片协议', () => {
  const handlers = new Map<string, (request: Request) => Response | Promise<Response>>()

  beforeEach(() => {
    handlers.clear()
    protocolMock.handle.mockReset()
    protocolMock.handle.mockImplementation(
      (scheme: string, handler: (request: Request) => Response) => {
        handlers.set(scheme, handler)
      }
    )
    netMock.fetch.mockClear()
    registerPantryProtocols({
      resolveInlineImage: async (id) => (id === 'img-1' ? '/managed/img-1.png' : null),
      resolveThumb: async (id) => (id === 'img-1' ? '/managed/thumb-1.png' : null),
      resolveSticker: (id) => (id === 'sticker-1' ? '/managed/sticker-1.png' : null),
      resolveAvatar: async (hash) => (hash === 'a'.repeat(64) ? '/managed/avatar.webp' : null),
      resolveNwtImage: (id) =>
        id === 'nwt-1' ? { mime: 'image/png', bytes: Buffer.from('png') } : null,
      resolveNwtAvatar: async (uid, digest) =>
        uid === 'u1' && digest === 'd1'
          ? { mimeType: 'image/jpeg', data: Buffer.from('jpg') }
          : null
    })
  })

  it('把六个自定义 scheme 登记为可 fetch 的标准安全协议', () => {
    expect(pantryProtocolSchemes().map((item) => item.scheme)).toEqual([
      'pantry-img',
      'pantry-thumb',
      'pantry-sticker',
      'pantry-avatar',
      'pantry-nwt-image',
      'pantry-nwt-avatar'
    ])
    expect(pantryProtocolSchemes()[0]?.privileges).toMatchObject({
      standard: true,
      secure: true,
      supportFetchAPI: true,
      stream: true
    })
  })

  it('按主机名读取受管文件，未登记路径返回 404', async () => {
    const img = handlers.get('pantry-img')!
    await expect(
      Promise.resolve(img(new Request('pantry-img://img-1'))).then((res) => res.status)
    ).resolves.toBe(200)
    expect(netMock.fetch).toHaveBeenCalledWith('file:///managed/img-1.png')
    await expect(
      Promise.resolve(img(new Request('pantry-img://missing'))).then((res) => res.status)
    ).resolves.toBe(404)
  })

  it('头像只接受固定 host 与合法哈希', async () => {
    const avatar = handlers.get('pantry-avatar')!
    const hash = 'a'.repeat(64)
    await expect(
      Promise.resolve(avatar(new Request(`pantry-avatar://asset/${hash}`))).then(
        (res) => res.status
      )
    ).resolves.toBe(200)
    await expect(
      Promise.resolve(avatar(new Request(`pantry-avatar://${hash}`))).then((res) => res.status)
    ).resolves.toBe(404)
  })
})
