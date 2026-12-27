import {
  chmodSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { AssistantEndpoint, AssistantPatch } from '../../shared/assistant'
import { AssistantConfig, normalizeEndpoint, validateKey } from './assistant-config'

const chat: AssistantEndpoint = {
  protocol: 'chat',
  baseUrl: 'http://127.0.0.1:8080/team/v1',
  model: 'chat-test',
  effort: 'default',
  adaptive: false
}
const embedding: AssistantEndpoint = { ...chat, protocol: 'embedding', model: 'vector-test' }
const cipher = {
  encryptString: async (text: string) => Buffer.from(text).reverse(),
  decryptString: async (data: Buffer) => data.reverse().toString()
}

let root: string
let file: string
beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'pantry-assistant-'))
  file = join(root, 'assistant.json')
})
afterEach(() => rmSync(root, { recursive: true, force: true }))

describe('个人助手配置', () => {
  it('默认不启用、不创建文件，内网免密服务可直接保存并重启', async () => {
    const config = await AssistantConfig.open(root)
    expect(config.view()).toMatchObject({
      revision: 0,
      enabled: false,
      name: '灵犀',
      hints: true,
      followUps: false,
      replyStyle: 'auto',
      excluded: [],
      chat: null,
      embedding: null,
      hasChatKey: false,
      hasEmbeddingKey: false,
      embeddingOffline: false
    })
    await expect(config.save({ revision: 0, enabled: true })).rejects.toThrow('unavailable')
    expect(readdirSync(root)).toEqual([])
    const view = await config.save({
      revision: 0,
      enabled: true,
      name: '  阿\u200b茶 ',
      chat,
      excluded: ['group:a', 'group:a']
    })
    expect(view).toMatchObject({ revision: 1, name: '阿茶', excluded: ['group:a'], enabled: true })
    const again = await AssistantConfig.open(root)
    expect(again.view()).toEqual(view)
    expect(again.keyFor(chat)).toBe('')
    expect(readdirSync(root)).toEqual(['assistant.json'])
    view.chat!.model = 'edited'
    view.excluded.length = 0
    expect(config.view()).toEqual(again.view())
    await expect(config.save({ revision: 0, hints: false })).rejects.toThrow('stale')
    expect((await AssistantConfig.open(root)).view()).toEqual(again.view())
  })

  it('旧配置默认贴合对话，单独保存回复习惯保留原有服务和排除范围', async () => {
    const previous = await (
      await AssistantConfig.open(root, cipher)
    ).save({
      revision: 0,
      name: '小茶',
      hints: false,
      chat,
      chatKey: 'test-key',
      enabled: true,
      excluded: ['group:a']
    })
    const data = JSON.parse(readFileSync(file, 'utf8'))
    delete data.settings.replyStyle
    delete data.settings.learnStyle
    writeFileSync(file, JSON.stringify(data))
    const config = await AssistantConfig.open(root, cipher)
    expect(config.view()).toEqual({ ...previous, replyStyle: 'auto' })
    expect(config.view().learnStyle).toBe(false)
    await expect(
      config.save({ revision: 1, learnStyle: 1 } as unknown as AssistantPatch)
    ).rejects.toThrow('parameters')
    const saved = await config.save({ revision: 1, replyStyle: 'concise' })
    expect(saved).toEqual({ ...previous, revision: 2, replyStyle: 'concise' })
    await expect(config.save({ revision: 1, replyStyle: 'casual' })).rejects.toThrow('stale')
    const again = await AssistantConfig.open(root, cipher)
    expect(again.view()).toEqual(saved)
    expect(again.keyFor(chat)).toBe('test-key')
    expect((await again.save({ revision: 2, hints: true, learnStyle: true })).replyStyle).toBe(
      'concise'
    )
    expect((await AssistantConfig.open(root, cipher)).view().learnStyle).toBe(true)
  })

  it('旧版助手升级后不自动开启跟进提醒，关闭输入框提示保留跟进偏好', async () => {
    const previous = await (
      await AssistantConfig.open(root, cipher)
    ).save({
      revision: 0,
      enabled: true,
      chat,
      chatKey: 'test-key',
      learnStyle: true,
      excluded: ['group:a']
    })
    const data = JSON.parse(readFileSync(file, 'utf8'))
    delete data.settings.followUps
    writeFileSync(file, JSON.stringify(data))
    const config = await AssistantConfig.open(root, cipher)
    expect(config.view()).toEqual({ ...previous, followUps: false })
    await config.save({ revision: 1, followUps: true })
    await config.save({ revision: 2, hints: false })
    const again = await AssistantConfig.open(root, cipher)
    expect(again.view()).toEqual({ ...previous, revision: 3, hints: false, followUps: true })
    expect((await again.save({ revision: 3, hints: true })).followUps).toBe(true)
    expect(await again.save({ revision: 4, followUps: false })).toEqual({
      ...previous,
      revision: 5
    })
    expect(again.keyFor(chat)).toBe('test-key')
  })

  it('对话和向量即使同地址也分开加密，返回值不携带密钥或密文', async () => {
    const config = await AssistantConfig.open(root, cipher)
    const view = await config.save({
      revision: 0,
      chat,
      embedding,
      chatKey: 'chat-secret',
      embeddingKey: 'vector-secret'
    })
    expect(view).toMatchObject({ hasChatKey: true, hasEmbeddingKey: true })
    expect(view).not.toHaveProperty('chatKey')
    expect(view).not.toHaveProperty('embeddingKey')
    expect(JSON.stringify(view)).not.toContain('secret')
    expect(readFileSync(file, 'utf8')).not.toContain('secret')
    expect(readdirSync(root)).toEqual(['assistant.json'])
    const again = await AssistantConfig.open(root, cipher)
    expect(again.keyFor(embedding)).toBe('vector-secret')
    expect(again.keyFor(chat)).toBe('chat-secret')
    const alternate = { ...chat, model: 'another', baseUrl: chat.baseUrl + '/chat/completions/' }
    expect(again.keyFor(alternate)).toBe('chat-secret')
    expect(await again.save({ revision: 1, chat: alternate, embedding: null })).toMatchObject({
      hasChatKey: true,
      hasEmbeddingKey: false,
      chat: { baseUrl: chat.baseUrl, model: 'another' }
    })
    expect(again.keyFor(embedding)).toBe('')
    expect((await AssistantConfig.open(root, cipher)).keyFor(chat)).toBe('chat-secret')
  })

  it.each([
    { ...chat, protocol: 'responses' as const },
    { ...chat, baseUrl: 'http://127.0.0.1:8080/other/v1' }
  ])('切换到 $protocol $baseUrl 时测试、保存、改回均不沿用旧密钥', async (next) => {
    const config = await AssistantConfig.open(root, cipher)
    await config.save({ revision: 0, chat, chatKey: 'test-key' })
    expect(config.keyFor(next)).toBe('')
    expect((await config.save({ revision: 1, chat: next })).hasChatKey).toBe(false)
    await config.save({ revision: 2, chat })
    expect((await AssistantConfig.open(root, cipher)).keyFor(chat)).toBe('')
  })

  it('没有系统钥匙串时在当前用户目录加密保存，两种服务重启后可以分别沿用、替换和清除', async () => {
    const config = await AssistantConfig.open(root)
    const saved = await config.save({
      revision: 0,
      chat,
      embedding,
      chatKey: 'chat-secret',
      embeddingKey: 'vector-secret'
    })
    expect(JSON.stringify(saved)).not.toContain('secret')
    expect(readFileSync(file, 'utf8')).not.toContain('secret')
    const keyFile = join(root, 'assistant.key')
    expect(readFileSync(keyFile)).toHaveLength(32)
    if (process.platform !== 'win32') expect(statSync(keyFile).mode & 0o777).toBe(0o600)
    const first = JSON.parse(readFileSync(file, 'utf8'))
    const again = await AssistantConfig.open(root)
    expect(again.view()).toEqual(saved)
    expect(again.keyFor(chat)).toBe('chat-secret')
    expect(again.keyFor(embedding)).toBe('vector-secret')
    await again.save({ revision: 1, name: '小茶', chatKey: 'chat-secret' })
    const second = JSON.parse(readFileSync(file, 'utf8'))
    expect(second.chatKey).not.toBe(first.chatKey)
    expect(second.embeddingKey).toBe(first.embeddingKey)
    const updated = await AssistantConfig.open(root, cipher)
    expect(updated.keyFor(chat)).toBe('chat-secret')
    await updated.save({ revision: 2, chatKey: 'replacement' })
    const mixed = await AssistantConfig.open(root, cipher)
    expect(mixed.keyFor(chat)).toBe('replacement')
    expect(mixed.keyFor(embedding)).toBe('vector-secret')
    await mixed.save({ revision: 3, chatKey: '', embedding: null })
    expect((await AssistantConfig.open(root)).view()).toMatchObject({
      hasChatKey: false,
      hasEmbeddingKey: false,
      missingChatKey: false,
      missingEmbeddingKey: false
    })
    expect(JSON.parse(readFileSync(file, 'utf8'))).toMatchObject({
      chatKey: null,
      embeddingKey: null
    })
  })

  it('本地密文被篡改或替换了服务地址后不能被使用，也不能误认为免密', async () => {
    await (
      await AssistantConfig.open(root)
    ).save({ revision: 0, chat, embedding, chatKey: 'chat-secret', embeddingKey: 'vector-secret' })
    const data = JSON.parse(readFileSync(file, 'utf8'))
    data.chatKey = data.chatKey.slice(0, -4) + (data.chatKey.endsWith('AAAA') ? 'BBBB' : 'AAAA')
    data.settings.embedding.baseUrl = 'http://127.0.0.1:8888/v1'
    writeFileSync(file, JSON.stringify(data))
    const changed = await AssistantConfig.open(root)
    expect(changed.view()).toMatchObject({ missingChatKey: true, missingEmbeddingKey: true })
    expect(() => changed.keyFor(chat)).toThrow('auth')
    expect(() => changed.keyFor(data.settings.embedding)).toThrow('auth')
  })

  it('缺少本机加密文件时只读和保存其他设置不重建，恢复后沿用原密钥', async () => {
    await (await AssistantConfig.open(root)).save({ revision: 0, chat, chatKey: 'chat-secret' })
    const keyFile = join(root, 'assistant.key')
    const key = readFileSync(keyFile)
    rmSync(keyFile)
    const missing = await AssistantConfig.open(root)
    expect(missing.view().missingChatKey).toBe(true)
    await missing.save({ revision: 1, name: '小茶' })
    expect(readdirSync(root)).toEqual(['assistant.json'])
    writeFileSync(keyFile, key, { mode: 0o600 })
    expect((await AssistantConfig.open(root)).keyFor(chat)).toBe('chat-secret')
  })

  it.skipIf(process.platform === 'win32')(
    '本机加密文件权限过宽时拒绝读写，不覆盖已有密钥',
    async () => {
      await (await AssistantConfig.open(root)).save({ revision: 0, chat, chatKey: 'chat-secret' })
      const keyFile = join(root, 'assistant.key')
      chmodSync(keyFile, 0o644)
      const unsafe = await AssistantConfig.open(root)
      expect(unsafe.view().missingChatKey).toBe(true)
      await expect(unsafe.save({ revision: 1, chatKey: 'new-secret' })).rejects.toThrow(/^storage$/)
      chmodSync(keyFile, 0o600)
      expect((await AssistantConfig.open(root)).keyFor(chat)).toBe('chat-secret')
    }
  )

  it('旧版仅本次有效的标记仍须补填或明确清空，补填一次后即可跨重启使用', async () => {
    await (await AssistantConfig.open(root)).save({ revision: 0, chat, embedding, enabled: true })
    const data = JSON.parse(readFileSync(file, 'utf8'))
    writeFileSync(file, JSON.stringify({ ...data, chatKey: '' }))
    const again = await AssistantConfig.open(root)
    expect(again.view()).toMatchObject({
      enabled: true,
      hasChatKey: false,
      missingChatKey: true,
      missingEmbeddingKey: false
    })
    expect(() => again.keyFor(chat)).toThrow('auth')
    expect(again.keyFor(embedding)).toBe('')
    await again.save({ revision: 1, hints: false })
    const next = await AssistantConfig.open(root)
    expect(() => next.keyFor(chat)).toThrow('auth')
    await next.save({ revision: 2, chatKey: 'replacement' })
    expect((await AssistantConfig.open(root)).keyFor(chat)).toBe('replacement')
    await next.save({ revision: 3, chatKey: '' })
    expect((await AssistantConfig.open(root)).keyFor(chat)).toBe('')
  })

  it('系统解密失败时保留密文，恢复后仍校验密文绑定的服务地址', async () => {
    await (
      await AssistantConfig.open(root, cipher)
    ).save({ revision: 0, embedding, embeddingKey: 'test-key' })
    const locked = await AssistantConfig.open(root, {
      ...cipher,
      decryptString: async () => {
        throw new Error('locked')
      }
    })
    expect(() => locked.keyFor(embedding)).toThrow('auth')
    expect((await locked.save({ revision: 1, name: '小茶' })).missingEmbeddingKey).toBe(true)
    expect((await AssistantConfig.open(root, cipher)).keyFor(embedding)).toBe('test-key')
    const other = { ...embedding, baseUrl: 'http://127.0.0.1:8888/v1' }
    writeFileSync(file, readFileSync(file, 'utf8').replace(embedding.baseUrl, other.baseUrl))
    const mismatch = await AssistantConfig.open(root, cipher)
    expect(() => mismatch.keyFor(other)).toThrow('auth')
  })

  it('加密或写盘失败时不发布新配置，错误不带密钥或系统路径', async () => {
    const broken = await AssistantConfig.open(root, {
      ...cipher,
      encryptString: async (s: string) => {
        throw new Error(s)
      }
    })
    await broken.save({ revision: 0, chat })
    await expect(broken.save({ revision: 1, chatKey: 'secret', enabled: true })).rejects.toThrow(
      /^storage$/
    )
    expect(broken.view()).toMatchObject({ revision: 1, enabled: false, hasChatKey: false })
    expect((await AssistantConfig.open(root, cipher)).view()).toEqual(broken.view())
    const unwritable = await AssistantConfig.open(file)
    await expect(unwritable.save({ revision: 0, chat })).rejects.toThrow(/^storage$/)
    expect(unwritable.view().revision).toBe(0)
  })

  it('拒绝损坏的授权范围和非法 IPC 字段，失败不改变版本', async () => {
    const config = await AssistantConfig.open(root)
    for (const patch of [
      null,
      [],
      {},
      { revision: NaN },
      { revision: 1.5 },
      { revision: -1 },
      { revision: '0' },
      ...[
        { replyStyle: null },
        { replyStyle: 'other' },
        { replyStyle: ['polite'] },
        { replyStyle: undefined },
        { followUps: 'false' },
        { followUps: undefined },
        { followUps: 1 },
        { followUps: null },
        { enabled: 0 },
        { hints: 'false' },
        { excluded: [7] },
        { excluded: [null] },
        { excluded: [''] },
        { excluded: ['a'.repeat(129)] },
        { excluded: 'all' },
        { name: '' },
        { name: '茶'.repeat(13) },
        { chatKey: 'orphan' },
        { chat, chatKey: null },
        { embedding: chat },
        { chat: embedding },
        { hasChatKey: true },
        { chat: { ...chat, apiKey: 'secret' } }
      ].map((p) => ({ revision: 0, ...p }))
    ])
      await expect(config.save(patch as AssistantPatch)).rejects.toThrow(/^(parameters|auth)$/)
    expect(config.view().revision).toBe(0)
    await config.save({ revision: 0, enabled: true, chat, excluded: ['test'] })
    writeFileSync(file, readFileSync(file, 'utf8').replace('"test"', 'false'))
    expect((await AssistantConfig.open(root)).view().enabled).toBe(false)
  })

  it('校验模型、协议、思考组合、地址和请求头', () => {
    for (const partial of [
      { model: ' ' },
      { model: 1 },
      { model: 'two words' },
      { protocol: 'other' },
      { adaptive: 'false' },
      { effort: 'unknown' },
      { adaptive: true },
      { protocol: 'embedding', effort: 'off' },
      { protocol: 'claude', effort: 'low' },
      { protocol: 'claude', adaptive: true, effort: 'off' }
    ])
      expect(() => normalizeEndpoint({ ...chat, ...partial })).toThrow('parameters')
    const claude = { ...chat, protocol: 'claude', adaptive: true, effort: 'medium' }
    expect(normalizeEndpoint(claude)).toEqual(claude)
    for (const baseUrl of [
      null,
      'file:///tmp',
      'http://u:p@localhost',
      chat.baseUrl + '/messages'
    ]) {
      expect(() => normalizeEndpoint({ ...chat, baseUrl })).toThrow('address')
    }
    for (const key of [null, 1, 'key\r\nx: y', 'key\0', '密钥', 'x'.repeat(4097)]) {
      expect(() => validateKey(key)).toThrow('auth')
    }
  })
})
