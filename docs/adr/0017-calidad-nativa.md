# ADR 0017 — Calidad nativa (Android)

- Estado: aceptada
- Fecha: 2026-10-09

## Contexto

La app debe sentirse nativa en Android: barra de estado y splash coherentes con el tema
oscuro, teclado y safe areas correctos, botón atrás funcional, funcionamiento offline y
artefactos compilables (APK/AAB).

## Decisión

- **Barra de estado** oscura (`Style.Dark` = texto claro) con fondo `#0b0d12`; **splash**
  oscuro con `launchAutoHide` y sin spinner.
- **Teclado**: `resize: 'body'` para que el layout se adapte al abrirse.
- **Botón atrás**: `@capacitor/app` (`backButton`) recula en el historial si puede y, si no,
  sale de la app. `NativeShell` lo registra solo en nativo.
- **Háptica**: `@capacitor/haptics` en nativo, con `navigator.vibrate` como respaldo web.
- **Pantalla encendida**: `@capacitor-community/keep-awake` evita que la pantalla se apague
  durante el entreno (nativo `FLAG_KEEP_SCREEN_ON`; web Screen Wake Lock API). Se activa con
  sesión en curso o en pausa (`useKeepAwake`) y se libera al terminar/abandonar.
- **Niveles**: `minSdk 24`, `targetSdk`/`compileSdk 36`.
- **JDK 21** es requisito del toolchain de Gradle de Capacitor 8 y sus plugins; se documenta
  en `docs/RELEASE_ANDROID.md` (con solo JDK 17 el build falla).
- **Offline** por diseño (bundle estático + IndexedDB, sin red).
- Icono/splash personalizados y keystore de release quedan **pendientes** (ver
  `docs/RELEASE_ANDROID.md`).

## Consecuencias

- `bun run android:debug` y `bundleRelease` producen APK/AAB con el SDK 36 y JDK 21.
- El AAB release va firmado con la keystore de debug hasta que se configure una real.
- Probar en emulador real sigue pendiente (no verificable en este entorno sin levantar un
  emulador).
