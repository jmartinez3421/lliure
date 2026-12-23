# ADR 0048 — Efectos de sonido del juego

- Estado: aceptado
- Fecha: 2026-12-23

## Contexto

Solo sonaban el reproductor (un pitido seco) y Calma. En una app con XP, misiones y armería,
las recompensas eran mudas.

## Decisión

1. **Paleta sintetizada** en `src/infrastructure/audio/gameAudio.ts`: cada efecto es una lista
   de notas, sin archivos ni conexión. Casi todas salen de la misma escala para que combinen.
   Un test limita duración (1,8 s) y volumen conjunto (0,5).
2. **Una sola puerta**: `useFeedback` (`src/hooks/useFeedback.ts`) da sonido y vibración según
   Ajustes y espera a conocerlos antes de sonar. Sustituye a `useHapticTap` y a `beep`.
3. **Qué suena**: botón principal, energía del día, tocar a Floki, inicio de ejercicio, inicio
   de descanso (distinto), cuenta atrás 3-2-1 (`countdownSecond`, no en pasos de menos de 5 s),
   recoger una misión, comprar, poner o quitar un accesorio y la celebración.
4. **Qué no suena**: navegación, botones secundarios y una sesión sin XP. Lo que suena significa
   algo.
5. **Celebración**: un único efecto, el más importante (nivel, insignia o final), y una sola vez.
   Tras Calma no hay efecto de final, porque ya suena la campana; nivel e insignia esperan 2 s.
6. **Audio bloqueado**: si el sistema tarda más de 300 ms en permitir el audio, el efecto se
   descarta en vez de acumularse.

## Consecuencias

- Los sonidos de Calma siguen aparte (`src/infrastructure/audio`): son largos y se cancelan.
- Un ladrido creíble de Floki necesitaría una grabación real.
