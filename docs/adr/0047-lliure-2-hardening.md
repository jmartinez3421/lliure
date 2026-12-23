# ADR 0047 — Cierre de Lliure 2.0

- Estado: aceptado
- Fecha: 2026-12-23
- Origen: Fase 8 de `docs/plan_maestro_lliure_2_0_floki.md`

## Decisión

1. **Recordatorios con la voz de Floki**: tres frases por tipo, elegidas por día de la
   semana y sin repetir dos días seguidos. La planificación no cambia: mismos avisos, misma
   franja de silencio y mismas categorías desactivables. Un test rechaza promesas y culpa.
2. **Una sola versión de la app**: `APP_VERSION` sale de `package.json`. El informe de
   diagnóstico decía «1.1.0» a mano.
3. **Limpieza**: fuera los textos sin uso en los tres idiomas y los componentes
   `PagePlaceholder`, `BrandMark` y `EmptyState`.
4. **Las rutas de la 1.x se mantienen** como redirección (`legacyRedirects`): cuestan unas
   líneas y evitan romper accesos guardados.
5. **La versión de publicación no se toca aquí**: `package.json` y `versionCode` se suben al
   preparar el lanzamiento (ver `docs/RELEASE_ANDROID.md`).

## Consecuencias

- `planDay` (`src/domain/planning/daily-plan.ts`) solo lo usan los tests; se conserva
  porque el ADR 0027 lo define como parte del motor.
