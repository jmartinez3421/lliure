# ADR 0051 — Floki en 3D

- Estado: aceptado
- Fecha: 2026-12-23
- Sustituye: el papel del dibujo del ADR 0043, que queda como respaldo de los ejercicios
- Amplía: ADR 0044 (animaciones) y ADR 0046 (armería)
- Diseño: `docs/superpowers/specs/2026-12-23-floki-3d-design.md`

## Contexto

El dibujo plano no enseña la profundidad: un giro de cadera, unas rodillas que se abren o un pie
que apoya de canto. 41 ejercicios la fingían acortando brazos y piernas.

## Decisión

1. **Un modelo hecho por código.** Las formas viven en `scripts/floki3d`; `bun run floki:mesh`
   genera `floki.mesh`. Estilo anime: color plano y contorno de tinta, sin textura de pelo.
2. **El clip sigue siendo la fuente.** Cada uno lleva `depth`, de tres clases: `profile` y `front`
   parten de los ángulos del dibujo y añaden lo que falta con `extra`; `own` se escribe entero en
   3D. `content:validate` falla si a un ejercicio le falta o si es imposible.
3. **La postura es dominio puro** (`src/domain/mascot`): sin `three` ni React. Manos y pies llegan
   a sus apoyos por cinemática inversa.
4. **Un solo escenario** WebGL, que se muda a la pantalla que lo pide. `three` y la malla se cargan
   con `import()` después de pintar: al arranque solo se suma una foto.
5. **`Floki`** en las pantallas y **`Floki3d`** en los ejercicios. Nadie más conoce `three`.
6. **El detalle baja solo:** completo, ligero (sin sombra, 30 imágenes por segundo) y sin 3D. El
   ligero se recuerda en ese aparato; no se exporta.
7. **Respaldo:** sin 3D, los ejercicios enseñan el dibujo animado y el resto, una foto del modelo;
   en la Guarida, con el accesorio que se prueba. Si Android retira la gráfica en segundo plano,
   Floki vuelve al recuperarla; si la pierde más de tres veces en un minuto, se queda el
   respaldo. Mientras carga un ejercicio se ve su foto y, si tarda más de 2,5 s, el dibujo.
8. **El build vigila el peso** (`scripts/check-build.ts`): `three` solo en su trozo (`stage-*`), trozos
   iniciales de 500 kB como mucho, malla de 600 kB comprimidos y fotos de 30 kB.

## Consecuencias

- La app pesa unos 0,8 MB más comprimida. El modelo no pasa de 150 000 triángulos por imagen.
- El dibujo pierde los accesorios y las caras que no salen en ejercicios. Las animaciones propias
  de Floki solo existen en 3D.
- Al cambiar la cara, la malla o un accesorio hay que rehacer las fotos en `/dev/floki-3d` y subir
  `LOOK` en `photos.ts`.
- Con varios accesorios puestos, la foto de un aparato sin 3D enseña uno solo, y solo en reposo o
  al guiñar: cansado, en Calma y al celebrar sale sin ellos.
- Medido a 60 imágenes por segundo en una Adreno 750. **En un móvil de gama baja no se ha medido:**
  ahí la red es la bajada automática de detalle.
- El entorno de tests no tiene WebGL: el aspecto se revisa a mano en `/dev/floki-3d`.
