# Testing

Stack: **Vitest 5** con entorno `happy-dom` y Testing Library. Los tests viven junto al
código en `src/**/*.{test,spec}.{ts,tsx}`.

```bash
bun run test         # una pasada (vitest run)
bun run test:watch   # modo watch
```

## Configuración

- La config de test está dentro de `vite.config.ts` (campo `test`), con los mismos alias
  `@/` y `$/` que la app.
- Setup global en `src/tests/setup.ts`: matchers de `@testing-library/jest-dom`, limpieza
  automática tras cada test y stubs defensivos de `matchMedia` / `ResizeObserver` si el
  entorno no los trae.
- `css: false`: las hojas (Tailwind/HeroUI) no se procesan en tests; los componentes usan
  clases, no CSS importado directamente.

## Estado actual (Fases 1–6)

- `src/tests/locales.test.ts` — paridad de claves entre `en` (base), `es` y `ca`.
- `src/tests/shell.test.tsx` — render de la shell, navegación inferior y cambio de idioma.
- `src/tests/localized.test.ts` — `localize`/`localizeList` y fallback a español.
- `src/tests/prescription.test.ts` — estimación de duración y coherencia mode/unit.
- `src/tests/readiness.test.ts` — semáforo verde/ámbar/rojo y banderas rojas.
- `src/tests/content.test.ts` — el manifiesto valida sin errores y detecta contenido inválido.
- `src/tests/persistence.test.ts` — Dexie con `fake-indexeddb`: persistencia tras reapertura, export/import con backup, import destructivo, rechazo de `schemaVersion` futuro y migraciones idempotentes.
- `src/tests/onboarding-model.test.ts` — validación por paso, frecuencia por defecto, plan inicial determinista y semana ISO.
- `src/tests/onboarding.test.tsx` — flujo completo del wizard con repositorios reales sobre `fake-indexeddb` (crea y guarda el perfil) y prefill en modo edición.
- `src/tests/recommendation.test.ts` — casos obligatorios del motor (bandera roja, dolor 6, dolor 4, kickboxing en 2 h + aductor, overhead, día doble, noche, DOMS de gemelo antes de montaña) y determinismo.
- `src/tests/today.test.tsx` — check-in verde → recomendación lista; bandera roja → parada con mensaje de seguridad.
- `src/tests/player-machine.test.ts` — pasos por lado, tiempo por timestamps, pausa/reanudación, avance a completado y restauración con tiempo transcurrido.
- `src/tests/active-session.test.ts` — guardar/cargar/limpiar la sesión activa y sobrevivir a una reapertura.

## Pendiente

- E2E con Playwright (`test:e2e`) se añadirá en la fase de calidad end-to-end.
- Validación de contenido (`content:validate`) llega con el contenido en la Fase 2.
- Pruebas nativas en emulador Android (API 24 y actual) en la Fase 10.
