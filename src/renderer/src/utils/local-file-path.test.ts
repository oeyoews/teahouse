import { afterEach, describe, expect, it, vi } from 'vitest'
import { localFilePath } from './local-file-path'

describe('本地文件路径', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('通过 preload 读取拖拽文件的磁盘路径', () => {
    const file = { name: '资料.pdf' } as File
    const getPathForFile = vi.fn(() => '/tmp/资料.pdf')
    vi.stubGlobal('window', { pantry: { getPathForFile } })
    expect(localFilePath(file)).toBe('/tmp/资料.pdf')
    expect(getPathForFile).toHaveBeenCalledWith(file)
  })

  it('非磁盘文件或读取失败时返回空路径', () => {
    vi.stubGlobal('window', {
      pantry: { getPathForFile: vi.fn(() => '') }
    })
    expect(localFilePath({ name: 'blob' } as File)).toBe('')

    vi.stubGlobal('window', {
      pantry: {
        getPathForFile: vi.fn(() => {
          throw new Error('invalid file')
        })
      }
    })
    expect(localFilePath({ name: 'broken' } as File)).toBe('')
  })
})
