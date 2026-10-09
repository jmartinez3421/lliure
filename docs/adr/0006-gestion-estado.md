# ADR 0006 — Gestión de estado

- Estado: aceptada
- Fecha: 2026-10-09

## Contexto

No hay backend en el MVP. TanStack Query está orientado a estado de servidor asíncrono y
se descarta como capa base local. El reproductor requiere estados coherentes y
persistencia frecuente.

## Decisión

- Estado de UI: hooks de React y `useReducer`/context local por feature.
- Sesión activa y temporizador: store pequeño con una **máquina de estados explícita**
  (`PlayerState`), sin booleanos incoherentes.
- Persistencia: los repositorios (puertos) son la única vía de escritura; estado global
  mínimo.
- Temporizador basado en **timestamps monotónicos**, nunca decrementos acumulativos.

## Consecuencias

- Un único lugar decide las transiciones del player; se cubre con tests unitarios.
- No se introducen Redux/Zustand/TanStack Query salvo necesidad probada posterior.
