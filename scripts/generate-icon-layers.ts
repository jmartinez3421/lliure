import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import sharp from 'sharp'

/**
 * Genera las capas PNG del icono adaptativo Android a las densidades reales.
 *
 * `@capacitor/assets` 3.x deja estas capas a 192 px (usa las tallas del icono
 * legado); el icono adaptativo necesita 81–432 px para no verse blando en
 * pantallas de alta densidad. Este script parte de los SVG de `assets/`.
 */
const densities: Record<string, number> = {
  ldpi: 81,
  mdpi: 108,
  hdpi: 162,
  xhdpi: 216,
  xxhdpi: 324,
  xxxhdpi: 432,
}

const resPath = 'android/app/src/main/res'

const foreground = await readFile('assets/icon-foreground.svg')
const background = await readFile('assets/icon-background.svg')

for (const [density, size] of Object.entries(densities)) {
  const dir = join(resPath, `mipmap-${density}`)
  await sharp(foreground, { density: 900 })
    .resize(size, size)
    .png()
    .toFile(join(dir, 'ic_launcher_foreground.png'))
  await sharp(background, { density: 900 })
    .resize(size, size)
    .png()
    .toFile(join(dir, 'ic_launcher_background.png'))
}

console.log('Capas adaptativas del icono generadas (81–432 px).')
