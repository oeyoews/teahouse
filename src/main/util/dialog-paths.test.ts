import { beforeEach, describe, expect, it, vi } from 'vitest'

const dialogMock = vi.hoisted(() => ({
  showOpenDialog: vi.fn(),
  showSaveDialog: vi.fn()
}))

vi.mock('electron', () => ({
  dialog: dialogMock
}))

import {
  rememberedDialogDirectory,
  resetRememberedDialogDirectory,
  showOpenDialog,
  showSaveDialog
} from './dialog-paths'

describe('文件对话框默认目录', () => {
  beforeEach(() => {
    resetRememberedDialogDirectory()
    dialogMock.showOpenDialog.mockReset()
    dialogMock.showSaveDialog.mockReset()
  })

  it('首次打开不改写 defaultPath，选中后记住目录', async () => {
    dialogMock.showOpenDialog.mockResolvedValue({
      canceled: false,
      filePaths: ['/tmp/docs/report.pdf']
    })
    await showOpenDialog({ properties: ['openFile'] })
    expect(dialogMock.showOpenDialog).toHaveBeenCalledWith({ properties: ['openFile'] })
    expect(rememberedDialogDirectory()).toBe('/tmp/docs')
  })

  it('后续未指定路径的打开对话框回到上次目录', async () => {
    dialogMock.showOpenDialog
      .mockResolvedValueOnce({ canceled: false, filePaths: ['/tmp/docs/report.pdf'] })
      .mockResolvedValueOnce({ canceled: true, filePaths: [] })
    await showOpenDialog({ properties: ['openFile'] })
    await showOpenDialog({ properties: ['openFile'] })
    expect(dialogMock.showOpenDialog).toHaveBeenLastCalledWith({
      properties: ['openFile'],
      defaultPath: '/tmp/docs'
    })
  })

  it('另存为只有文件名时拼到上次目录', async () => {
    dialogMock.showOpenDialog.mockResolvedValue({
      canceled: false,
      filePaths: ['/tmp/pics']
    })
    dialogMock.showSaveDialog.mockResolvedValue({ canceled: false, filePath: '/tmp/pics/a.png' })
    await showOpenDialog({ properties: ['openDirectory'] })
    await showSaveDialog({ defaultPath: 'a.png' })
    expect(dialogMock.showSaveDialog).toHaveBeenCalledWith({ defaultPath: '/tmp/pics/a.png' })
    expect(rememberedDialogDirectory()).toBe('/tmp/pics')
  })

  it('已有绝对 defaultPath 时保持原路径', async () => {
    dialogMock.showOpenDialog.mockResolvedValue({
      canceled: false,
      filePaths: ['/tmp/docs/report.pdf']
    })
    dialogMock.showSaveDialog.mockResolvedValue({ canceled: true })
    await showOpenDialog({ properties: ['openFile'] })
    await showSaveDialog({ defaultPath: '/home/me/Pictures/shot.png' })
    expect(dialogMock.showSaveDialog).toHaveBeenCalledWith({
      defaultPath: '/home/me/Pictures/shot.png'
    })
  })
})
