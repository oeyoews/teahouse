import { defineStore } from 'pinia'
import type { UpdateAvailability, UpdateProgress } from '../../../shared/ipc'

const idleProgress = (): UpdateProgress => ({ phase: 'idle' })

// 局域网自更新提示（决议 #166/#324）：发现可用源，并跟踪索包、下载、校验与安装进度。
export const useUpdateStore = defineStore('update', {
  state: () => ({
    available: null as UpdateAvailability | null,
    progress: idleProgress(),
    initialized: false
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
    async init(): Promise<void> {
      if (this.initialized) return
      this.initialized = true
      this.available = await window.pantry.checkUpdate()
      this.progress = await window.pantry.getUpdateProgress()
      window.pantry.onUpdateAvailable((info) => {
        this.available = info
      })
      window.pantry.onUpdateProgress((progress) => {
        this.progress = progress
      })
    }
  }
})
