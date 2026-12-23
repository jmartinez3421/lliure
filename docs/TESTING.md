# Testing

Stack: **Vitest 5** con entorno `happy-dom` y Testing Library. Los tests viven junto al
código en `src/**/*.{test,spec}.{ts,tsx}`.

```bash
bun run test         # una pasada (vitest run)
bun run test:watch   # modo watch
bun run test:coverage # cobertura de dominio/aplicación (V8)
```

## Configuración

- La config de test está dentro de `vite.config.ts` (campo `test`), con los mismos alias
  `@/` y `$/` que la app.
- Setup global en `src/tests/setup.ts`: matchers de `@testing-library/jest-dom`, limpieza
  automática tras cada test y stubs defensivos de `matchMedia` / `ResizeObserver` si el
  entorno no los trae.
- `css: false`: las hojas (Tailwind/HeroUI) no se procesan en tests; los componentes usan
  clases, no CSS importado directamente.

## Estado actual (Fases 1–11 · 1.0.0)

- `src/tests/locales.test.ts` — paridad de claves entre `en` (base), `es` y `ca`.
- `src/tests/shell.test.tsx` — render de la shell, navegación inferior y cambio de idioma.
- `src/tests/localized.test.ts` — `localize`/`localizeList` y fallback a español.
- `src/tests/prescription.test.ts` — estimación de duración y coherencia mode/unit.
- `src/tests/readiness.test.ts` — semáforo verde/ámbar/rojo y banderas rojas.
- `src/tests/content.test.ts` — el manifiesto valida sin errores y detecta contenido inválido; incluye las reglas de higiene: duplicados sin marcar, `duplicateOf` irresoluble, ciclos de progresión y colisión de alias.
- `src/tests/catalog-doc.test.ts` — `docs/CATALOG.md` está sincronizado con el contenido (falla si deriva).
- `src/tests/persistence.test.ts` — Dexie con `fake-indexeddb`: persistencia tras reapertura, export/import con backup, import destructivo, rechazo de `schemaVersion` futuro, migraciones idempotentes y la migración **v6** (`006_session_integrity`) desde una base v5 real.
- `src/tests/session-log.test.ts` — ejecución real: completado/parcial/saltado/sustituido, series y lados completados, segundos y motivo de salto, `completedItemSeconds` y propiedad «un estado por item».
- `src/tests/restrictions.test.ts` — vigencia/caducidad, estrategia por defecto y filtrado de restricciones activas.
- `src/tests/restrictions-recommendation.test.ts` — el motor excluye regiones evitadas, limita métodos intensos en zonas «reduce», ignora restricciones caducadas y modera con energía/recuperación bajas.
- `src/tests/theme-parity.test.ts` — la paleta de pruebas coincide con el CSS y los tokens de juego cumplen AA.
- `src/tests/gamification-domain.test.ts` — XP, niveles, racha con escudos, misiones, armería e insignias.
- `src/tests/gamification-persistence.test.ts` — Dexie v14, migración desde v13 y exportación v4.
- `src/tests/today-gamification.test.tsx` — estadísticas, misiones y rango en Senda y Guarida.
- `src/tests/mascot-support.test.ts` — apoyos fijos, saltos y validación de clips.
- `src/tests/exercise-animations.test.tsx` — un clip válido por ejercicio, alternativa para los propios y Floki en reproductor y ficha.
- `src/tests/wellness-domain.test.ts`, `wellness-content.test.ts` — línea temporal, reloj y protocolos de Calma.
- `src/tests/wellness-audio.test.ts` — sonido sintetizado y voz, también donde no existen.
- `src/tests/calm.test.tsx` — filtros, prácticas completas y parciales, y retomar una a medias.
- `scripts/floki3d/mesh.test.ts` — malla de Floki en presupuesto y al día.
- `src/tests/floki-{pose3d,depth,validate3d,model3d,quality,stage}.test.ts` — Floki 3D: cinemática, conversión, validación, modelo, niveles y escenario (sin WebGL real).
- `src/tests/floki-{own-clips,accessories3d,component,photos,screens}.test.*` — sus animaciones, accesorios, fotos y pantallas.
- `src/tests/floki-{extra,motion3d,props3d,presets}.test.ts` — técnica de los ejercicios en 3D: apoyos, palmas, continuidad del movimiento, contactos y objetos.
- `src/tests/floki-build.test.ts` — presupuesto del build: 3D fuera del arranque y pesos.
- `src/tests/floki-3d-demo.test.tsx` — Floki 3D en un ejercicio y sus respaldos.
- `src/tests/floki-voice.test.ts` — qué dice Floki, Calma sugerida y recompensas.
- `src/tests/game-loop.test.tsx` — Senda, celebraciones, armería e insignias.
- `src/tests/wolf-rig.test.tsx` — dibujo de respaldo: esqueleto, interpolación, caras y animación.
- `src/tests/gamification-kit.test.tsx` — kit de gamificación: háptica, valores accesibles, estados y axe.
- `src/tests/theme-contrast.test.ts` — contraste WCAG AA de los tokens dark y light (texto, muted, acento y semánticos).
- `src/tests/player-machine.test.ts` — además: registros por paso (completado/saltado), terminar antes, retroceder descarta el registro y restauración de `records`.
- `src/tests/onboarding-model.test.ts` — validación por paso, frecuencia por defecto, plan inicial determinista y semana ISO.
- `src/tests/onboarding.test.tsx` — onboarding de 3 pasos con repositorios reales sobre `fake-indexeddb`.
- `src/tests/profile-editor.test.tsx` — edición del perfil sin perder identidad ni ajustes.
- `src/tests/quick-checkin.test.ts` y `today-quick-checkin.test.tsx` — chips, señales del motor y protección del dolor registrado.
- `src/tests/recommendation.test.ts` — casos obligatorios del motor (bandera roja, dolor 6, dolor 4, kickboxing en 2 h + aductor, overhead, día doble, noche, DOMS de gemelo antes de montaña) y determinismo.
- `src/tests/recommendation-invariants.test.ts` — invariantes (determinismo, sin duplicados, equipo disponible, sin regiones evitadas, duración acotada), traza explicable, tolerancia y **golden cases versionados**.
- `src/tests/program.test.ts` — progreso recalculado desde sesiones realizadas, rotación del siguiente paso, descarga, elegibilidad y conteo de sesiones del programa.
- `src/tests/progress-metrics.test.ts` — incluye planificado vs ejecutado, tolerancia (saltos), insights con datos justificativos y separación de versiones de protocolo en las tendencias.
- `src/tests/goals.test.ts` — objetivo semanal (sesiones/minutos), constancia compasiva (sin reset), resumen con acción y ajuste de duración.
- `src/tests/persistence.test.ts` — incluye las tablas `activeBreathing` y `analyticsEvents` y las migraciones v10/v11.
- `src/tests/analytics.test.ts` — saneado, sumidero en memoria aislado (sin estado de módulo), agregados y **informe de diagnóstico sin datos personales**.
- `src/tests/robustness.test.ts` — guardado y agregación con **1.500 sesiones** en IndexedDB (rendimiento/robustez de historiales largos).
- `src/tests/reminders.test.ts` — incluye franja de silencio (incluso cruzando medianoche) y categorías desactivadas.
- `src/tests/today.test.tsx` — check-in verde → recomendación lista; bandera roja → parada con mensaje de seguridad.
- `src/tests/player-machine.test.ts` — pasos por lado, tiempo por timestamps, pausa/reanudación, avance a completado y restauración con tiempo transcurrido.
- `src/tests/active-session.test.ts` — guardar/cargar/limpiar la sesión activa y sobrevivir a una reapertura.
- `src/tests/routine-duration.test.ts` — suma de segundos de una rutina e ignorar labels sin dosis.
- `src/tests/routine-builder.test.tsx` — crear una rutina propia en el constructor y comprobar que se guarda.
- `src/tests/progress-metrics.test.ts` — agregados puros: minutos, regiones, tendencias, seguimiento 24 h, semanas y medias.
- `src/tests/progress.test.tsx` — registrar/borrar una evaluación y borrar una sesión, comprobando que recalcula.
- `src/tests/reminders.test.ts` — planificación pura (días/ids/tiempo inválido), reconciliación con scheduler falso (concedido/denegado/no soportado) y persistencia de recordatorios.
- `src/tests/profile-reminders.test.tsx` — añadir un recordatorio desde Perfil sin permiso no rompe y queda guardado.
- `src/tests/export-import.test.ts` — normalización de exports antiguos (rellena arrays), rechazo de app/versión ajena, import con backup, **validación sin lanzar**, **archivo corrupto que no modifica la base** y **merge idempotente** (importar dos veces no duplica).
- `src/tests/a11y.test.tsx` — axe sin violaciones en las pantallas clave (color-contrast desactivado en happy-dom).
- `src/tests/content.test.ts` — incluye que el contenido vigente no tiene lenguaje prohibido y que se detecta.
- `src/tests/number-input.test.tsx` — el input numérico deja vaciar el campo y escribir otro valor, y restaura el último válido al salir vacío.
- `src/tests/keep-awake.test.tsx` — la pantalla se mantiene encendida con sesión activa y se libera al parar (plugin mockeado).

## Cobertura

`bun run test:coverage` (V8) sobre `src/domain` y `src/application`. Medido el
2026-12-23 (Lliure 2.0): **94,57 % sentencias / 87,42 % ramas / 96,49 % funciones /
97,05 % líneas** (703 tests). Sin umbrales bloqueantes.

## Nativo (Android)

- Requisitos y comandos en `docs/RELEASE_ANDROID.md` (**Gradle requiere JDK 21**).
- Verificado el 2026-12-23 con Lliure 2.0: `assembleDebug` y emulador Pixel 10 (Android 17).
  Actualizar encima de la 1.2.5 conserva sesiones, respiración y recordatorios (Dexie 13 → 15);
  45–49 fps con Floki en marcha; el botón atrás y retomar una práctica tras cerrar la app
  funcionan.
- Pendiente: dispositivo físico (sonido, vibración, notificaciones), API 24 y firma de
  release.

## Fixtures

- `src/tests/fixtures/` contiene factorías deterministas y anonimizadas para construir
  escenarios (perfil nuevo, multideporte, poco tiempo, dolor, fatiga, restricción regional,
  doble sesión, descanso e histórico largo), además de un catálogo mínimo de prueba.
- No se importan desde código de producción; solo desde tests.

## Pendiente

- **E2E**: decisión de la Fase 0 → se usará **Vitest Browser Mode** (no Playwright), para
  reutilizar el runner ya presente. Implementación diferida; aún no hay script `test:e2e`.
- Pruebas nativas en emulador Android (API 24 y actual) y en dispositivo físico.
