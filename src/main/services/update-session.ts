// 用户确认后的更新会话（决议 #324）：索包、下载进度、包内版本核对、安装重启。
import { UPDATE_REQUEST_TTL_MS } from './updater'

export type UpdatePhase =
  | 'idle'
  | 'requesting'
  | 'waiting'
  | 'downloading'
  | 'verifying'
  | 'applying'
  | 'failed'

export type UpdateFailReason =
  | 'unavailable'
  | 'timeout'
  | 'download'
  | 'verify'
  | 'unsupported'
  | 'apply'

export interface UpdateProgress {
  phase: UpdatePhase
  version?: string
  fromName?: string
  percent?: number
  reason?: UpdateFailReason
}

export interface UpdateTransferProgress {
  transferId: string
  peerId: string
  name: string
  savedPath: string
  status: string
  bytesDone: number
  totalSize: number
}

export interface UpdateSessionTarget {
  nodeId: string
  version: string
  fromName: string
  platform: 'win' | 'linux' | 'mac'
  arch: 'x64' | 'ia32' | 'arm64'
}

export interface UpdateSessionDeps {
  requestPackage: (target: UpdateSessionTarget) => Promise<boolean>
  findLocalPackage: (target: UpdateSessionTarget) => string | null
  verifyPackage: (path: string, target: UpdateSessionTarget) => Promise<boolean>
  applyPackage: (path: string) => Promise<void>
  canApply: () => boolean
  quit: () => void
  onProgress: (progress: UpdateProgress) => void
  now?: () => number
  wait?: (ms: number) => Promise<void>
  applyDelayMs?: number
}

export class UpdateSession {
  private progress: UpdateProgress = { phase: 'idle' }
  private target: UpdateSessionTarget | null = null
  private timer: ReturnType<typeof setTimeout> | null = null
  private applying = false

  constructor(private readonly deps: UpdateSessionDeps) {}

  current(): UpdateProgress {
    return this.progress
  }

  busy(): boolean {
    return (
      this.progress.phase === 'requesting' ||
      this.progress.phase === 'waiting' ||
      this.progress.phase === 'downloading' ||
      this.progress.phase === 'verifying' ||
      this.progress.phase === 'applying'
    )
  }

  async start(target: UpdateSessionTarget): Promise<boolean> {
    if (this.busy()) return true
    this.target = target
    this.setProgress({
      phase: 'requesting',
      version: target.version,
      fromName: target.fromName
    })
    const existing = this.deps.findLocalPackage(target)
    if (existing && (await this.deps.verifyPackage(existing, target).catch(() => false))) {
      const ready = await this.applyVerified(existing, target)
      if (ready) return true
    }
    let sent = false
    try {
      sent = await this.deps.requestPackage(target)
    } catch {
      sent = false
    }
    if (!sent) {
      this.fail('unavailable')
      return false
    }
    this.setProgress({
      phase: 'waiting',
      version: target.version,
      fromName: target.fromName
    })
    this.armTimeout()
    return true
  }

  onTransfer(update: UpdateTransferProgress): void {
    const target = this.target
    if (!target || !this.busy() || this.applying) return
    if (update.peerId !== target.nodeId) return
    if (update.status === 'offering' || update.status === 'accepted') {
      this.clearTimeout()
      const percent =
        update.totalSize > 0
          ? Math.max(0, Math.min(100, Math.round((update.bytesDone / update.totalSize) * 100)))
          : 0
      this.setProgress({
        phase: 'downloading',
        version: target.version,
        fromName: target.fromName,
        percent
      })
      return
    }
    if (update.status === 'failed' || update.status === 'canceled' || update.status === 'declined') {
      this.fail('download')
      return
    }
    if (update.status === 'done') {
      this.clearTimeout()
      void this.verifyDownloaded(update.savedPath, target)
    }
  }

  private async verifyDownloaded(path: string, target: UpdateSessionTarget): Promise<void> {
    this.setProgress({
      phase: 'verifying',
      version: target.version,
      fromName: target.fromName
    })
    let valid = false
    try {
      valid = path.length > 0 && (await this.deps.verifyPackage(path, target))
    } catch {
      valid = false
    }
    if (!valid) {
      this.fail('verify')
      return
    }
    await this.applyVerified(path, target)
  }

  private async applyVerified(path: string, target: UpdateSessionTarget): Promise<boolean> {
    if (!this.deps.canApply()) {
      this.fail('unsupported')
      return false
    }
    this.applying = true
    this.setProgress({
      phase: 'applying',
      version: target.version,
      fromName: target.fromName
    })
    const wait = this.deps.wait ?? ((ms) => new Promise((resolve) => setTimeout(resolve, ms)))
    await wait(this.deps.applyDelayMs ?? 1200)
    try {
      await this.deps.applyPackage(path)
      this.deps.quit()
      return true
    } catch {
      this.applying = false
      this.fail('apply')
      return false
    }
  }

  private armTimeout(): void {
    this.clearTimeout()
    this.timer = setTimeout(() => {
      if (this.progress.phase === 'waiting') this.fail('timeout')
    }, UPDATE_REQUEST_TTL_MS)
    this.timer.unref?.()
  }

  private fail(reason: UpdateFailReason): void {
    this.clearTimeout()
    this.applying = false
    this.setProgress({
      phase: 'failed',
      version: this.target?.version,
      fromName: this.target?.fromName,
      reason
    })
  }

  private setProgress(progress: UpdateProgress): void {
    this.progress = progress
    this.deps.onProgress(progress)
  }

  private clearTimeout(): void {
    if (!this.timer) return
    clearTimeout(this.timer)
    this.timer = null
  }
}

export { UPDATE_REQUEST_TTL_MS }
