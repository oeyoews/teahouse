import { expect, it } from 'vitest'
import { hasLoginStartArg, LOGIN_START_ARG } from './login-start'

it('识别登录项自启参数', () => {
  expect(LOGIN_START_ARG).toBe('--login-start')
  expect(hasLoginStartArg(['electron', '.'])).toBe(false)
  expect(hasLoginStartArg(['electron', '.', LOGIN_START_ARG])).toBe(true)
})