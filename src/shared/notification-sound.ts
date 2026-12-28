import type { Emphasis } from 'cuelume'
import type { SoundName } from 'cuelume'
import type { ThemeName } from 'cuelume'

/** 可选的新消息提示音（Cuelume bubble 主题） */
export const NOTIFICATION_CUES = ['ready', 'attention'] as const satisfies readonly SoundName[]

export type PlayableNotificationSound = (typeof NOTIFICATION_CUES)[number]
export type NotificationSound = 'none' | PlayableNotificationSound

export const NOTIFICATION_SOUND_NONE = 'none' as const

export const NOTIFICATION_SOUNDS = [NOTIFICATION_SOUND_NONE, ...NOTIFICATION_CUES] as const

/** 出厂默认：bubble 主题的 ready */
export const DEFAULT_NOTIFICATION_SOUND: PlayableNotificationSound = 'ready'
export const DEFAULT_NOTIFICATION_THEME: ThemeName = 'bubble'
export const DEFAULT_NOTIFICATION_EMPHASIS: Emphasis = 'strong'

const LEGACY_SOUNDS = new Set(['drop', 'wood', 'ding', 'wechat'])

export const NOTIFICATION_SOUND_LABELS: Record<PlayableNotificationSound, string> = {
  attention: '提示音·提醒',
  ready: '提示音·就绪'
}

export function isPlayableNotificationSound(value: unknown): value is PlayableNotificationSound {
  return value === 'attention' || value === 'ready'
}

export function isNotificationSound(value: unknown): value is NotificationSound {
  return value === NOTIFICATION_SOUND_NONE || isPlayableNotificationSound(value)
}

/** 未设置、旧版或其它 cue → ready；显式 none / attention 原样保留。 */
export function normalizeNotificationSound(value: unknown): NotificationSound {
  if (value === NOTIFICATION_SOUND_NONE) return NOTIFICATION_SOUND_NONE
  if (value === 'attention') return 'attention'
  if (value === 'ready') return 'ready'
  if (LEGACY_SOUNDS.has(value as string)) return DEFAULT_NOTIFICATION_SOUND
  return DEFAULT_NOTIFICATION_SOUND
}

export function playableSoundOptions(): PlayableNotificationSound[] {
  return [...NOTIFICATION_CUES]
}