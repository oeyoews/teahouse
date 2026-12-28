import type { UpdateFailReason, UpdateProgress } from '../../../shared/ipc'
import { tr } from './i18n'

export function updateProgressHint(progress: UpdateProgress): string {
  if (progress.phase === 'requesting') return tr('正在请求安装包…')
  if (progress.phase === 'waiting') return tr('正在等待对方发送安装包…')
  if (progress.phase === 'downloading') {
    return tr('正在下载 {0}%', { 0: progress.percent ?? 0 })
  }
  if (progress.phase === 'verifying') return tr('正在校验安装包…')
  if (progress.phase === 'applying') return tr('即将重启更新')
  if (progress.phase === 'failed') return updateFailHint(progress.reason)
  return ''
}

export function updateFailHint(reason: UpdateFailReason | undefined): string {
  if (reason === 'timeout') return tr('对方暂未提供安装包，请稍后重试。')
  if (reason === 'download') return tr('安装包下载失败，请稍后重试。')
  if (reason === 'verify') return tr('安装包校验失败，请稍后重试。')
  if (reason === 'unsupported') return tr('当前安装形态不支持自动更新，请使用安装版。')
  if (reason === 'apply') return tr('安装未能启动，请稍后重试。')
  return tr('请求未送达，请稍后重试。')
}

export function updateActionLabel(progress: UpdateProgress, fallback: string): string {
  if (progress.phase === 'requesting' || progress.phase === 'waiting') return tr('请求中')
  if (progress.phase === 'downloading') return tr('下载中')
  if (progress.phase === 'verifying') return tr('校验中')
  if (progress.phase === 'applying') return tr('即将重启')
  if (progress.phase === 'failed') return tr('重试')
  return fallback
}
