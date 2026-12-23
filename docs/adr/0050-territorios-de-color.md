# ADR 0050 — Territorios de color (sistema visual v3)

- Estado: aceptado
- Fecha: 2026-12-23
- Sustituye en lo visual a: ADR 0039 (restyling minimalista)

## Contexto

La app tiene niveles, racha, misiones y un lobo que hace los ejercicios, pero se veía
como una herramienta de gestión: superficies neutras, un solo acento y listas de filas
iguales. ADR 0039 lo pidió así a propósito. El usuario pide ahora lo contrario: que
atrape, con el lenguaje de las apps de aprendizaje con juego (color sólido, relieve,
mascota) y de las de lectura breve (tarjetas a todo color en colecciones).

## Decisión

1. **Seis tonos con intención** (`mint`, `aurora`, `glacier`, `ember`, `amber`, `berry`).
   Cada uno trae relleno, texto encima, canto y texto sobre papel, iguales en claro y
   oscuro. Cada destino tiene el suyo (Senda menta, Calma aurora, Explorar glaciar,
   Guarida ámbar) y cada contenido también: tipo de rutina, zona, objetivo o práctica.
   El reparto vive en `src/components/ui/tones.ts`.
2. **La clase `tone-*` fija el color y los componentes solo usan `bg-tone`,
   `text-tone-text`…** Así una pieza sirve para los seis sin variantes ni hex.
3. **Relieve en todo lo pulsable**: canto sólido de 3–5 px que se hunde al tocar.
   Sin degradados, sin sombras difuminadas y sin desenfoque: barato en un Android medio.
4. **Dentro de un bloque de color, la acción primaria es papel blanco.** Sigue habiendo
   una sola por pantalla.
5. **Senda es un camino**: Floki en su tundra, cómo llegas, y tres paradas unidas por un
   sendero (moverse, Calma, misiones). La semana se dibuja como otro camino.
6. **Calma y Explorar son para descubrir**: carruseles de tarjetas a todo color por
   colección, con «Ver las N» para la lista entera. Al buscar, siempre lista.
7. **Tipografía de titular propia**: Nunito ExtraBold (SIL OFL), un solo archivo de 59 kB
   empaquetado. El texto corrido sigue en la fuente del sistema.
8. **Menos ruido donde toca**: el reproductor deja el color para el descanso, que se
   reconoce de lejos; ajustes, datos y formularios usan solo paneles neutros con relieve.

## Límites que no cambian

- Atrae por atractivo, no por presión: nada de urgencia, culpa ni premios al azar. Un día
  sin sesión se ve como un hueco del camino, sin aviso ni tachón.
- Con molestias, la tarjeta de la sesión pasa de naranja a azul, Floki no bromea y, si
  se saltó algo por dolor, la celebración no lanza confeti.
- Las reglas de XP, racha, misiones y premios son las de ADR 0042 y 0046.
- El dibujo, las poses y los colores de Floki no se tocan (ADR 0043).
- Nunca solo color: visto, candado, icono o texto acompañan a cada estado.

## Consecuencias

- `theme-parity.test.ts` comprueba el contraste AA de los seis tonos (texto sobre el
  relleno y sobre papel) y que el canto se distinga.
- El ámbar no llega a 3:1 sobre el carril claro de una barra: por eso todas las barras
  llevan su cifra al lado.
- `.card` y `.button` de HeroUI se adaptan en `globals.css` (`@layer components`): las
  pantallas tranquilas cambian sin tocar su código.
- Desaparecen `nav-active` y la cápsula translúcida: la barra es opaca.
