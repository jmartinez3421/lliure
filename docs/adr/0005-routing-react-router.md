# ADR 0005 — Routing con React Router v8

- Estado: aceptada
- Fecha: 2026-10-09

## Contexto

Bottom navigation con 5 secciones y una pantalla de sesión a pantalla completa.
Verificado el 2026-10-09: React Router **8.4.0** (v8.0 el 2026-06-17). La v8 elimina
`react-router-dom` (el paquete es `react-router`), exige Node 22+/Vite 7+/React 19+ y
actualizar desde v7 no es un cambio de ruptura.

## Decisión

Usar `react-router` v8 en modo SPA declarativo (sin framework mode ni SSR). Las rutas de
primer nivel mapean a los 5 tabs; la ruta de sesión (`/player`) se renderiza fuera del
layout con navegación oculta.

## Consecuencias

- No usar `react-router-dom`.
- En Capacitor el enrutado debe funcionar sobre `file://`/WebView: validar hash history o
  fallback SPA y el botón atrás nativo en Fase 10.
