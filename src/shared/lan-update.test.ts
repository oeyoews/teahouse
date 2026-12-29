import { describe, expect, it } from 'vitest'
import {
  DEFAULT_LAN_UPDATE_MODE,
  isLanUpdateMode,
  normalizeLanUpdateMode
} from './lan-update'

describe('lanUpdateMode', () => {
  it('合法档位与缺省', () => {
    expect(isLanUpdateMode('auto')).toBe(true)
    expect(isLanUpdateMode('manual')).toBe(true)
    expect(isLanUpdateMode('off')).toBe(true)
    expect(isLanUpdateMode('')).toBe(false)
    expect(normalizeLanUpdateMode(undefined)).toBe(DEFAULT_LAN_UPDATE_MODE)
    expect(normalizeLanUpdateMode('bogus')).toBe(DEFAULT_LAN_UPDATE_MODE)
  })
})