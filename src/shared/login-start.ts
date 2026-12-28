/** 登录项 / autostart 启动时附带，主进程据此不弹出主窗口（托盘常驻）。 */
export const LOGIN_START_ARG = '--login-start' as const

export function hasLoginStartArg(argv: readonly string[]): boolean {
  return argv.includes(LOGIN_START_ARG)
}