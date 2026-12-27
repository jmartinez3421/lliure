import { describe, expect, it } from 'vitest'
import { serviceWorkerCode } from '../vite/service-worker'

const TEMPLATE = 'const VERSION = __VERSION__\nconst FILES = __FILES__\n'
const file = (path: string, text = path) => ({
  path,
  bytes: new TextEncoder().encode(text),
})
const files = [file('index.html'), file('assets/a-1.js'), file('icons/i.png')]
const version = (code: string) => /VERSION = "(\w+)"/.exec(code)?.[1]

describe('service worker', () => {
  it('guarda todo el build, con la portada como «/»', () => {
    const code = serviceWorkerCode(TEMPLATE, [...files, file('sw.js')])
    const list = JSON.parse(/FILES = (.+)/.exec(code)![1]!) as string[]
    expect(list).toEqual(['/', '/assets/a-1.js', '/icons/i.png'])
  })

  it('no depende del orden en que se leen los archivos', () => {
    expect(serviceWorkerCode(TEMPLATE, files.toReversed())).toBe(
      serviceWorkerCode(TEMPLATE, files),
    )
  })

  it('cambia de versión si cambia un archivo o el propio código', () => {
    const base = version(serviceWorkerCode(TEMPLATE, files))
    const edited = [file('index.html', 'otro'), ...files.slice(1)]
    expect(base).toBeTruthy()
    expect(version(serviceWorkerCode(TEMPLATE, edited))).not.toBe(base)
    expect(version(serviceWorkerCode(`${TEMPLATE}//`, files))).not.toBe(base)
  })
})
