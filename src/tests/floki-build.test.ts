import { describe, expect, it } from 'vitest'
import { buildIssues, type BuiltFile } from '../../scripts/build-budget'

const size = (kb: number) => 'x'.repeat(kb * 1000)
const file = (name: string, text: string): BuiltFile => ({
  name,
  bytes: new TextEncoder().encode(text),
})
const good = {
  html: '<script src="/assets/index-a.js"></script><link href="/assets/vendor-b.js">',
  files: [
    file('index-a.js', size(400)),
    file('vendor-b.js', size(300)),
    file('stage-c.js', `${size(600)} WebGLRenderer`),
    file('floki-d.mesh', size(550)),
    file('floki-idle-rebel-e.webp', size(10)),
  ],
  photos: ['floki-idle-rebel'],
}
const swap = (name: string, text?: string) => ({
  ...good,
  files: [
    ...good.files.filter((item) => item.name !== name),
    ...(text === undefined ? [] : [file(name, text)]),
  ],
})

describe('presupuesto del build', () => {
  it('un build como debe ser no avisa', () => {
    expect(buildIssues(good)).toEqual([])
  })
  it('avisa si el 3D se cuela en el arranque', () => {
    expect(buildIssues(swap('index-a.js', 'WebGLRenderer'))).toEqual([
      'index-a.js: el 3D está en el arranque',
    ])
  })
  it('avisa si se cuela en una pantalla que se carga aparte', () => {
    const leaked = {
      ...good,
      files: [...good.files, file('Floki-f.js', 'WebGLRenderer')],
    }
    expect(buildIssues(leaked)).toEqual([
      'Floki-f.js: lleva el 3D; solo puede ir en stage',
    ])
  })
  it('avisa si el 3D pide algo fuera de la app', () => {
    const remote = swap(
      'stage-c.js',
      'WebGLRenderer "http://www.w3.org/1999/xhtml" "https://cdn.ejemplo.com/a"',
    )
    expect(buildIssues(remote)).toEqual([
      'stage-c.js: pide https://cdn.ejemplo.com',
    ])
  })
  it('avisa si falta cualquiera de las fotos', () => {
    expect(
      buildIssues({ ...good, photos: ['floki-idle-rebel', 'golden-mat'] }),
    ).toEqual(['falta la foto golden-mat'])
  })
  it('avisa si un trozo del arranque pasa de 500 kB', () => {
    expect(buildIssues(swap('vendor-b.js', size(501)))[0]).toContain(
      'vendor-b.js',
    )
  })
  it('avisa si falta el 3D, la malla o la foto de Senda', () => {
    expect(buildIssues(swap('stage-c.js'))).toEqual(['falta el 3D'])
    expect(buildIssues(swap('floki-d.mesh'))).toEqual(['falta la malla'])
    expect(buildIssues(swap('floki-idle-rebel-e.webp'))).toEqual([
      'falta la foto floki-idle-rebel',
    ])
  })
  it('avisa si una foto pasa de 30 kB', () => {
    expect(buildIssues(swap('floki-idle-rebel-e.webp', size(31)))[0]).toContain(
      'floki-idle-rebel-e.webp',
    )
  })
})
