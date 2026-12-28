import { describe, expect, it, vi } from 'vitest'
import { UpdateSession, type UpdateSessionTarget } from './update-session'

const target: UpdateSessionTarget = {
  nodeId: 'node-a',
  version: '2.2.0',
  fromName: '张三',
  platform: 'win',
  arch: 'x64'
}

function session(over: Partial<ConstructorParameters<typeof UpdateSession>[0]> = {}) {
  const progress: unknown[] = []
  const deps = {
    requestPackage: vi.fn(async () => true),
    findLocalPackage: vi.fn(() => null),
    verifyPackage: vi.fn(async () => true),
    applyPackage: vi.fn(async () => undefined),
    canApply: vi.fn(() => true),
    quit: vi.fn(),
    onProgress: (item: unknown) => {
      progress.push(item)
    },
    wait: async () => undefined,
    applyDelayMs: 0,
    ...over
  }
  return { session: new UpdateSession(deps), deps, progress }
}

describe('UpdateSession', () => {
  it('确认后索包，下载完成即校验并启动安装', async () => {
    const { session: update, deps } = session()
    await expect(update.start(target)).resolves.toBe(true)
    expect(deps.requestPackage).toHaveBeenCalledWith(target)
    expect(update.current().phase).toBe('waiting')

    update.onTransfer({
      transferId: 't1',
      peerId: 'node-a',
      name: 'Teahouse-2.2.0-win-x64-setup.exe',
      savedPath: 'C:/updates/Teahouse-2.2.0-win-x64-setup.exe',
      status: 'accepted',
      bytesDone: 50,
      totalSize: 100
    })
    expect(update.current()).toMatchObject({ phase: 'downloading', percent: 50 })

    update.onTransfer({
      transferId: 't1',
      peerId: 'node-a',
      name: 'Teahouse-2.2.0-win-x64-setup.exe',
      savedPath: 'C:/updates/Teahouse-2.2.0-win-x64-setup.exe',
      status: 'done',
      bytesDone: 100,
      totalSize: 100
    })
    await vi.waitFor(() => expect(deps.quit).toHaveBeenCalled())
    expect(deps.verifyPackage).toHaveBeenCalled()
    expect(deps.applyPackage).toHaveBeenCalledWith('C:/updates/Teahouse-2.2.0-win-x64-setup.exe')
    expect(update.current().phase).toBe('applying')
  })

  it('本地已有匹配安装包时跳过索包，直接校验安装', async () => {
    const { session: update, deps } = session({
      findLocalPackage: vi.fn(() => '/data/updates/Teahouse-2.2.0-win-x64-setup.exe')
    })
    await expect(update.start(target)).resolves.toBe(true)
    expect(deps.requestPackage).not.toHaveBeenCalled()
    expect(deps.applyPackage).toHaveBeenCalled()
    expect(deps.quit).toHaveBeenCalled()
  })

  it('包内版本不符时失败且不安装', async () => {
    const { session: update, deps } = session({
      verifyPackage: vi.fn(async () => false)
    })
    await update.start(target)
    update.onTransfer({
      transferId: 't1',
      peerId: 'node-a',
      name: 'Teahouse-2.2.0-win-x64-setup.exe',
      savedPath: '/tmp/pkg.exe',
      status: 'done',
      bytesDone: 100,
      totalSize: 100
    })
    await vi.waitFor(() => expect(update.current().phase).toBe('failed'))
    expect(update.current().reason).toBe('verify')
    expect(deps.applyPackage).not.toHaveBeenCalled()
    expect(deps.quit).not.toHaveBeenCalled()
  })

  it('开发态或绿色版校验通过后拒绝自动安装', async () => {
    const { session: update, deps } = session({
      canApply: vi.fn(() => false)
    })
    await update.start(target)
    update.onTransfer({
      transferId: 't1',
      peerId: 'node-a',
      name: 'Teahouse-2.2.0-win-x64-setup.exe',
      savedPath: '/tmp/pkg.exe',
      status: 'done',
      bytesDone: 100,
      totalSize: 100
    })
    await vi.waitFor(() => expect(update.current().reason).toBe('unsupported'))
    expect(deps.applyPackage).not.toHaveBeenCalled()
  })
})
