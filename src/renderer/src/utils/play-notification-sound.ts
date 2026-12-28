import { play, setTheme, unlock } from 'cuelume'
import type { Emphasis } from 'cuelume'
import {
  DEFAULT_NOTIFICATION_EMPHASIS,
  DEFAULT_NOTIFICATION_THEME,
  isPlayableNotificationSound,
  type PlayableNotificationSound
} from '../../../shared/notification-sound'

let themeApplied = false

function prepareCuelume(): void {
  if (!themeApplied) {
    setTheme(DEFAULT_NOTIFICATION_THEME)
    themeApplied = true
  }
  void unlock()
}

export function playNotificationSound(
  sound: PlayableNotificationSound,
  options?: { emphasis?: Emphasis }
): void {
  prepareCuelume()
  play(sound, {
    theme: DEFAULT_NOTIFICATION_THEME,
    emphasis:
      options?.emphasis ?? (sound === 'attention' ? DEFAULT_NOTIFICATION_EMPHASIS : 'normal')
  })
}

export function initNotificationSoundPlayback(): () => void {
  prepareCuelume()
  const stop = window.pantry.onNotificationSound((sound) => {
    if (isPlayableNotificationSound(sound)) playNotificationSound(sound)
  })
  window.addEventListener('unload', stop, { once: true })
  return stop
}