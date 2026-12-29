import { afterEach, describe, expect, it, vi } from 'vitest'
import { useChatFileDrop } from './chat-file-drop'

function dropEvent(files: Array<{ name: string }>): DragEvent {
  return {
    dataTransfer: {
      types: ['Files'],
      files,
      dropEffect: 'none'
    },
    preventDefault: vi.fn()
  } as unknown as DragEvent
}

describe('聊天拖入文件', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('用本地路径发送拖入文件，忽略没有磁盘路径的项', async () => {
    vi.stubGlobal('window', {
      pantry: {
        getPathForFile: vi.fn((file: { name: string }) =>
          file.name === 'blob' ? '' : `/tmp/${file.name}`
        )
      }
    })
    const send = vi.fn(async () => undefined)
    const drop = useChatFileDrop(() => true, send)
    await drop.onDrop(dropEvent([{ name: '照片.png' }, { name: 'blob' }, { name: '照片.png' }]))
    expect(send).toHaveBeenCalledWith(['/tmp/照片.png'])
  })
})
