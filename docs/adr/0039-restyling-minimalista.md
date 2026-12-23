# ADR 0039 — Restyling minimalista (sistema visual v2)

- Estado: aceptado; sustituido en lo visual por ADR 0050
- Fecha: 2026-11-12
- Sustituye en lo visual a: ADR 0025 (UI y tema)
- Diseño: `docs/superpowers/specs/2026-11-12-restyling-minimalista-design.md`

## Contexto

La app llegó a la v1.1.0 completa de funcionalidad, pero la interfaz acumulaba capas
decorativas: halo radial fijo en el `body`, tarjetas, CTA y navegación con degradados,
sombras coloreadas y una densidad alta (Hoy apilaba seis bloques; la biblioteca
mostraba nueve selects y nueve botones de filtro antes de la primera fila). El
resultado era fatigoso y contradecía la idea de calma del producto.

## Decisión

1. **Paleta neutra con un solo acento**, en claro (`#F5F6F5` de fondo) y oscuro
   (petróleo `#0C1315`). La menta se conserva como acento en oscuro y se oscurece a
   `#0D5F51` en claro para mantener AA.
2. **Se retiran los degradados y el halo**: `--gradient-*`, `.bg-gradient-*`,
   `.text-gradient-accent` y `.nav-pill` dejan de existir. Los degradados solo quedan en
   el icono de app y en el orbe de respiración.
3. **Tema por defecto `system`** (antes `dark`), incluido el onboarding y
   `DEFAULT_SETTINGS`. El chrome (barra de estado, `theme-color`) sigue al tema resuelto.
4. **Navegación inferior en cápsula flotante** de 64 px con cinco destinos, etiqueta
   siempre visible y el activo en un círculo de tinta (`--nav-active`). Sin orbe.
5. **Un kit mínimo** (`ScreenHeader`, `SearchField`, `Tag`, `ListRow`) para que la
   consistencia no dependa de repetir clases.
6. **Biblioteca con buscador + drawer de filtros**: el estado vive en un único
   `ExerciseFilters` y la lógica en `src/features/exercises/filters.ts` (pura, testeada).
7. **Hoy con una sola tarjeta y una sola acción primaria**; el detalle (motivos,
   ejercicios, alternativas, cambios) pasa a una hoja inferior. El check-in es un botón
   que abre su propia hoja. «Respirar» gana una fila propia.

## Consecuencias

- `ThemeProvider` y el onboarding escriben `system`; quien ya eligió tema lo conserva.
- `index.html` aplica el tema del sistema antes del primer pintado y declara dos
  `theme-color`; `NativeShell` ajusta `StatusBar` al `resolvedTheme`.
- Los tests de contraste y de accesibilidad son la red de seguridad del cambio: cualquier
  hex nuevo obliga a actualizar `theme-contrast.test.ts`.
- Los assets de splash e icono siguen en petróleo: limitación conocida y documentada en
  `docs/BRAND.md`.
- ADR 0025 sigue vigente en lo funcional (estados de carga, una acción primaria,
  contraste); su descripción visual queda sustituida por esta.
