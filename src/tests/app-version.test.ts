import { expect, it } from 'vitest'
import packageJson from '../../package.json?raw'
import { APP_VERSION } from '@/app/version'

it('la versión del informe de diagnóstico es la de la app', () => {
  expect(APP_VERSION).toBe(JSON.parse(packageJson).version)
})
