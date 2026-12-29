import {
  dialog,
  type BrowserWindow,
  type OpenDialogOptions,
  type SaveDialogOptions
} from 'electron'
import { dirname, isAbsolute, join } from 'node:path'

let lastDirectory: string | undefined

function directoryOf(filePath: string, asDirectory: boolean): string {
  return asDirectory ? filePath : dirname(filePath)
}

function withOpenDefault(options: OpenDialogOptions): OpenDialogOptions {
  if (options.defaultPath || !lastDirectory) return options
  return { ...options, defaultPath: lastDirectory }
}

function withSaveDefault(options: SaveDialogOptions): SaveDialogOptions {
  if (!lastDirectory) return options
  const current = options.defaultPath
  if (!current) return { ...options, defaultPath: lastDirectory }
  if (!isAbsolute(current)) return { ...options, defaultPath: join(lastDirectory, current) }
  return options
}

function rememberOpen(result: Electron.OpenDialogReturnValue, options: OpenDialogOptions): void {
  const picked = result.filePaths[0]
  if (result.canceled || !picked) return
  lastDirectory = directoryOf(picked, options.properties?.includes('openDirectory') === true)
}

function rememberSave(result: Electron.SaveDialogReturnValue): void {
  if (result.canceled || !result.filePath) return
  lastDirectory = dirname(result.filePath)
}

export function rememberedDialogDirectory(): string | undefined {
  return lastDirectory
}

export function resetRememberedDialogDirectory(): void {
  lastDirectory = undefined
}

export async function showOpenDialog(
  options: OpenDialogOptions
): Promise<Electron.OpenDialogReturnValue>
export async function showOpenDialog(
  owner: BrowserWindow,
  options: OpenDialogOptions
): Promise<Electron.OpenDialogReturnValue>
export async function showOpenDialog(
  ownerOrOptions: BrowserWindow | OpenDialogOptions,
  maybeOptions?: OpenDialogOptions
): Promise<Electron.OpenDialogReturnValue> {
  const options = withOpenDefault(maybeOptions ?? (ownerOrOptions as OpenDialogOptions))
  const result =
    maybeOptions === undefined
      ? await dialog.showOpenDialog(options)
      : await dialog.showOpenDialog(ownerOrOptions as BrowserWindow, options)
  rememberOpen(result, options)
  return result
}

export async function showSaveDialog(
  options: SaveDialogOptions
): Promise<Electron.SaveDialogReturnValue>
export async function showSaveDialog(
  owner: BrowserWindow,
  options: SaveDialogOptions
): Promise<Electron.SaveDialogReturnValue>
export async function showSaveDialog(
  ownerOrOptions: BrowserWindow | SaveDialogOptions,
  maybeOptions?: SaveDialogOptions
): Promise<Electron.SaveDialogReturnValue> {
  const options = withSaveDefault(maybeOptions ?? (ownerOrOptions as SaveDialogOptions))
  const result =
    maybeOptions === undefined
      ? await dialog.showSaveDialog(options)
      : await dialog.showSaveDialog(ownerOrOptions as BrowserWindow, options)
  rememberSave(result)
  return result
}
