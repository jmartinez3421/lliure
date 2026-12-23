import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import sharp from 'sharp'

/**
 * Genera las capas PNG del icono adaptativo Android a las densidades reales, los
 * logos de la pantalla de arranque y los iconos web.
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

// `capacitor-assets` reescribe estos XML sin la capa monocroma: se restauran.
const adaptiveIcon = `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@mipmap/ic_launcher_background" />
    <foreground android:drawable="@mipmap/ic_launcher_foreground" />
    <monochrome android:drawable="@drawable/ic_launcher_monochrome" />
</adaptive-icon>
`
for (const name of ['ic_launcher', 'ic_launcher_round']) {
  await writeFile(
    join(resPath, 'mipmap-anydpi-v26', `${name}.xml`),
    adaptiveIcon,
  )
}

// Símbolo de la pantalla de arranque: `capacitor-assets` lo lee en PNG.
for (const name of ['logo', 'logo-dark']) {
  await sharp(`assets/${name}.svg`).png().toFile(`assets/${name}.png`)
}

// Web: el enmascarable va a sangre, con margen para cualquier recorte.
await mkdir('public/icons', { recursive: true })
const icon = 'public/lliure-icon.svg'
await sharp(icon).resize(192).png().toFile('public/icons/icon-192.png')
await sharp(icon).resize(512).png().toFile('public/icons/icon-512.png')
await sharp(background, { density: 900 })
  .resize(512)
  .composite([
    { input: await sharp(foreground, { density: 900 }).resize(512).toBuffer() },
  ])
  .png()
  .toFile('public/icons/icon-maskable-512.png')

console.log(
  'Capas adaptativas del icono generadas (81–432 px), más arranque y web.',
)
