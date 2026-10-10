# Release Android

## Requisitos

- **Bun** (gestor) y **Node 22+** (CLI de Capacitor).
- **JDK 21** para Gradle. Capacitor 8 y sus plugins usan `toolchain { languageVersion = 21 }`;
  con solo JDK 17 el build falla con *"matching {languageVersion=21}"*. En esta máquina sirve
  el JBR de Android Studio:
  `/Applications/Android Studio.app/Contents/jbr/Contents/Home` (o `brew install openjdk@21`).
- **Android SDK** con `platform 36` y `build-tools 36`, y `ANDROID_HOME` configurado.
- Android Studio **Otter 2025.2.1+** (AGP 8.13, Gradle 8.14.3).

## Comandos

```bash
bun run assets:generate   # genera iconos/splash Android desde assets/logo*.svg (@capacitor/assets)
bun run cap:sync          # build web + cap sync (copia dist y actualiza plugins)
bun run android:open      # abrir el proyecto en Android Studio
bun run android:run       # instalar y ejecutar en dispositivo/emulador
bun run android:debug     # cap sync + assembleDebug → APK debug
bun run android:release   # cap sync + bundleRelease → AAB release
bun run android:clean     # limpia el build de Gradle
```

`android:debug`/`android:release`/`android:clean` usan `scripts/android.ts`, que **resuelve
un JDK 21 automáticamente** (JAVA_HOME → `/usr/libexec/java_home -v 21` → JBR de Android
Studio → Homebrew openjdk@21). No hace falta exportar `JAVA_HOME`.

Build directo (si prefieres invocar Gradle a mano, fija `JAVA_HOME` a un JDK 21):

```bash
cd android
JAVA_HOME="/Applications/Android Studio.app/Contents/jbr/Contents/Home" \
  ./gradlew assembleDebug
```

En Windows, `scripts/android.ts` usa `gradlew.bat` automáticamente.

## Artefactos

Tras `android:debug`/`android:release`, `scripts/android.ts` copia el artefacto generado a
`builds/` (**ignorado por git**) con el nombre `Lliure_<version>.<formato>`, tomando la
versión del campo `version` de `package.json`:

- APK debug: `builds/Lliure_1.0.0.apk`
- AAB release: `builds/Lliure_1.0.0.aab`

El original sigue en `android/app/build/outputs/…`. El `versionName` de Android también se
lee de `package.json` (`android/app/build.gradle`), así que ambos se mantienen sincronizados
al subir la versión.

## Firma de release

La firma se lee de `android/keystore.properties` (**NO versionado**, ver `.gitignore`):

```
storeFile=lliure-release.jks
storePassword=…
keyAlias=lliure
keyPassword=…
```

`android/app/build.gradle` carga ese fichero si existe y aplica `signingConfigs.release`;
si **no** existe, el release queda sin firmar (CI sin secretos).

- Keystore: `android/lliure-release.jks` — PKCS12, alias `lliure`, RSA 2048, 10000 días.
- Plantilla: `android/keystore.properties.example`.
- Generar/regenerar:

```bash
keytool -genkeypair -v -keystore android/lliure-release.jks -alias lliure \
  -keyalg RSA -keysize 2048 -validity 10000 -storetype PKCS12
```

- Verificar la firma:

```bash
jarsigner -verify android/app/build/outputs/bundle/release/app-release.aab
```

> **Guarda una copia de seguridad** de la keystore y su contraseña en un gestor de secretos.
> Si se pierden, no podrás publicar actualizaciones con la misma identidad en Google Play.
> No subas nunca `*.jks` ni `keystore.properties` al repositorio.

En Google Play, sube el AAB con **Play App Signing**: esta keystore actúa como *upload key*.

## Permisos (manifiesto fusionado)

- `POST_NOTIFICATIONS`, `SCHEDULE_EXACT_ALARM`, `RECEIVE_BOOT_COMPLETED` — recordatorios
  locales (se piden **solo al activarlos**, Android 13+).
- `VIBRATE` — háptica.
- `INTERNET` — estándar del WebView de Capacitor (la app no hace llamadas de red).

## Offline

La app es un bundle estático + IndexedDB: **no hay llamadas de red** en el MVP. Funciona
sin conexión una vez instalada.

## Niveles de API

`minSdk 24`, `targetSdk`/`compileSdk 36` (ver `android/variables.gradle`).

## Pendiente

- **Keystore de release.**
- Pruebas en emulador API 24 y API actual (ver `docs/TESTING.md`).
