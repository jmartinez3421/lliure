# ADR 0052 — Versión web instalable

- Estado: aceptado
- Fecha: 2026-12-27
- Amplía: ADR 0017 (nativo) y ADR 0034 (rendimiento y robustez)

## Contexto

En iPhone no se puede pasar un archivo como el APK: compilar para iOS pide un Mac y TestFlight
cuesta 99 $ al año. La app ya guarda todo en el dispositivo y no tiene servidor.

## Decisión

1. **PWA en Vercel**, desde el mismo build que Android. `vercel.json` devuelve la portada en las
   rutas de la app, pero nunca en `assets/` ni `icons/`: un trozo que falta tiene que dar 404 y
   no colarse como HTML en la caché.
2. **Service worker propio** (`vite/sw.js`), sin dependencias. Guarda el build entero (unos 4,4 MB)
   al instalarse, y la app se sirve siempre de ahí.
3. **Una versión nueva espera** a que se cierre la app. Así no se mezclan trozos de dos versiones
   ni se corta un entreno.
4. **Solo en web y en producción.** Android lleva sus archivos dentro y no lo registra.
5. **Instalada, pide almacenamiento persistente.** En una pestaña no: algunos navegadores preguntan.

## Consecuencias

- Una versión nueva se descarga al abrir la app y se ve la siguiente vez que se abre.
- En iPhone no hay recordatorios ni vibración.
- Los datos dependen del dominio y de la app instalada: cambiar de dominio obliga a exportar e
  importar desde `/data`.
