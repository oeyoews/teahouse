export type AccentColor = 'tea' | 'blue' | 'graphite'
export type MessageDensity = 'compact' | 'standard' | 'relaxed'

/** 主界面空态摘录风格（决议 #82 扩展）：none 关闭，all 混合全部，其余按题材。 */
export type EmptyQuoteStyle =
  | 'none'
  | 'all'
  | 'chineseClassic'
  | 'chineseModern'
  | 'western'
  | 'eastern'

export const EMPTY_QUOTE_STYLES: EmptyQuoteStyle[] = [
  'none',
  'all',
  'chineseClassic',
  'chineseModern',
  'western',
  'eastern'
]

export function isEmptyQuoteStyle(value: unknown): value is EmptyQuoteStyle {
  return typeof value === 'string' && (EMPTY_QUOTE_STYLES as string[]).includes(value)
}

export const CHAT_FONT_SIZE_MIN = 13
export const CHAT_FONT_SIZE_MAX = 20

/** 首次启动、缺失配置和恢复默认外观共用一份初始值。 */
export const DEFAULT_APPEARANCE = {
  theme: 'light',
  accentColor: 'graphite',
  messageDensity: 'compact',
  chatFontSize: 14,
  fontScale: 100,
  emptyQuoteStyle: 'all'
} as const

export function isAccentColor(value: unknown): value is AccentColor {
  return value === 'tea' || value === 'blue' || value === 'graphite'
}

export function isMessageDensity(value: unknown): value is MessageDensity {
  return value === 'compact' || value === 'standard' || value === 'relaxed'
}

export function isChatFontSize(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isInteger(value) &&
    value >= CHAT_FONT_SIZE_MIN &&
    value <= CHAT_FONT_SIZE_MAX
  )
}
