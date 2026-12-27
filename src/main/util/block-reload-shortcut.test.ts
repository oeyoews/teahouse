import { describe, expect, it } from 'vitest'
import {
  type ReloadShortcutInput,
  isWebContentsReloadShortcut
} from './block-reload-shortcut'

const down = (partial: Partial<ReloadShortcutInput> & Pick<ReloadShortcutInput, 'key'>) =>
  isWebContentsReloadShortcut({
    type: 'keyDown',
    control: false,
    meta: false,
    alt: false,
    ...partial
  })

describe('拦截页面刷新快捷键', () => {
  it('拦截 F5 与 Ctrl/Cmd+R（含 Shift 硬刷新）', () => {
    expect(down({ key: 'F5' })).toBe(true)
    expect(down({ key: 'r', control: true })).toBe(true)
    expect(down({ key: 'R', control: true })).toBe(true)
    expect(down({ key: 'r', meta: true })).toBe(true)
  })

  it('放行普通输入与其它组合键', () => {
    expect(down({ key: 'r' })).toBe(false)
    expect(down({ key: 'r', control: true, alt: true })).toBe(false)
    expect(down({ key: 'v', control: true })).toBe(false)
    expect(isWebContentsReloadShortcut({ type: 'keyUp', key: 'F5', control: false, meta: false, alt: false })).toBe(
      false
    )
  })
})