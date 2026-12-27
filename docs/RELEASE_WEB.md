# Release web (Vercel + iPhone)

## Desplegar

1. En <https://vercel.com/new>, importa el repositorio `lliure`. `vercel.json` ya fija la
   instalación, el build y la carpeta; no hay variables de entorno.
2. Pulsa **Deploy**. Cada push a `main` publica una versión nueva.
3. Comparte la dirección de **producción** (`….vercel.app` o tu dominio), no la de una vista
   previa: esas suelen pedir sesión de Vercel y cambian en cada despliegue.

Elige el dominio antes de compartirlo: los datos se guardan por dominio y no se mueven solos.

## Instalar en iPhone

1. Abre la dirección en **Safari**.
2. **Compartir → Añadir a pantalla de inicio**.
3. Abre Lliure desde el icono, con conexión la primera vez, y haz ahí el onboarding: la app
   instalada no comparte datos con Safari.

## Actualizar

La versión nueva se descarga al abrir la app y se usa la siguiente vez que se abre. Para verla ya,
cierra la app del todo (deslizándola en el selector) y vuelve a abrirla.

## Diferencias con Android

- Sin recordatorios ni vibración.
- La pantalla encendida durante el entreno depende de la versión de iOS.
- Borrar la app del iPhone borra sus datos: antes, exporta desde **Tus datos** (`/data`).

## Probar en local

```bash
bun run build
bun run preview   # el service worker funciona en localhost
```

En desarrollo (`bun run dev`) no hay service worker.
