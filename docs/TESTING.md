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

## Estado actual (Fase 1)

- `src/tests/locales.test.ts` — paridad de claves entre `en` (base), `es` y `ca`.
- `src/tests/shell.test.tsx` — render de la shell, navegación inferior y cambio de idioma.

## Pendiente

- E2E con Playwright (`test:e2e`) se añadirá en la fase de calidad end-to-end.
- Validación de contenido (`content:validate`) llega con el contenido en la Fase 2.
- Pruebas nativas en emulador Android (API 24 y actual) en la Fase 10.
