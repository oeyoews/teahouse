import { defineStore } from 'pinia'
import type { UpdateAvailability, UpdateProgress } from '../../../shared/ipc'
import type { LanUpdateMode } from '../../../shared/lan-update'
import { normalizeLanUpdateMode } from '../../../shared/lan-update'

const idleProgress = (): UpdateProgress => ({ phase: 'idle' })

// 局域网自更新提示（决议 #166/#324）：发现可用源，并跟踪索包、下载、校验与安装进度。
export const useUpdateStore = defineStore('update', {
  state: () => ({
    available: null as UpdateAvailability | null,
    progress: idleProgress(),
    initialized: false,
    lanUpdateMode: 'auto' as LanUpdateMode
  }),
  getters: {
    busy(state): boolean {
      return (
        state.progress.phase === 'requesting' ||
        state.progress.phase === 'waiting' ||
        state.progress.phase === 'downloading' ||
        state.progress.phase === 'verifying' ||
        state.progress.phase === 'applying'
      )
    }
  },
  actions: {
    async applyLanUpdateMode(mode: LanUpdateMode): Promise<void> {
      this.lanUpdateMode = mode
      if (mode === 'auto') {
        this.available = await window.pantry.checkUpdate()
        return
      }
      this.available = null
    },
    async init(): Promise<void> {
      if (this.initialized) return
      this.initialized = true
      const settings = await window.pantry.getSettings()
      this.lanUpdateMode = normalizeLanUpdateMode(settings.lanUpdateMode)
      this.progress = await window.pantry.getUpdateProgress()
      window.pantry.onUpdateAvailable((info) => {
        if (this.lanUpdateMode === 'auto') this.available = info
      })
      window.pantry.onUpdateProgress((progress) => {
        this.progress = progress
      })
      if (this.lanUpdateMode === 'auto') {
        this.available = await window.pantry.checkUpdate()
      }
    }
  }
})