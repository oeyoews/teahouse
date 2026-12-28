import { describe, expect, it } from 'vitest'
import { updateActionLabel, updateProgressHint } from './update-progress'

describe('更新进度文案', () => {
  it('下载与安装阶段给出可读进度', () => {
    expect(updateProgressHint({ phase: 'downloading', percent: 42 })).toBe('正在下载 42%')
    expect(updateProgressHint({ phase: 'applying' })).toBe('即将重启更新')
    expect(updateActionLabel({ phase: 'failed' }, '同步更新')).toBe('重试')
  })
})
