/** 局域网内网更新策略：被动发现 / 仅关于页手动检测 / 关闭 */
export type LanUpdateMode = 'auto' | 'manual' | 'off'

export const DEFAULT_LAN_UPDATE_MODE: LanUpdateMode = 'auto'

export function isLanUpdateMode(value: unknown): value is LanUpdateMode {
  return value === 'auto' || value === 'manual' || value === 'off'
}

export function normalizeLanUpdateMode(value: unknown): LanUpdateMode {
  return isLanUpdateMode(value) ? value : DEFAULT_LAN_UPDATE_MODE
}