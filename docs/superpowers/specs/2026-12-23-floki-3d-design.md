# Floki en 3D en toda la app: diseño

- Fecha: 2026-12-23
- Estado: aprobado el 2026-12-23
- Parte de: la prueba en `src/features/dev/floki3d` (rama `spike/floki-3d`), que es desechable
- Cambia: ADR 0043 (dibujo de Floki) y ADR 0044 (animaciones). Se recogerá en un ADR 0051

## Qué queremos y por qué

Que Floki se vea mucho mejor y que los ejercicios se entiendan mejor, porque el dibujo plano
no puede enseñar la profundidad: un giro de cadera, unas rodillas que se abren, un pie que
apoya de canto.

**Lo que has decidido tú**

- Seguir en 3D a partir de la prueba.
- Estilo anime: color plano, contorno de tinta y mechones. Nada de textura de pelo.
- Floki es macho y rebelde: ojos rasgados, párpado caído, una ceja levantada, media sonrisa
  con colmillo. Ni dulce ni enfadado.
- La cola no puede entorpecer la vista del ejercicio.
- El modelo se usa en todos los sitios donde sale Floki, no solo en los ejercicios.

El resto son propuestas mías, marcadas como **[propuesta]** donde cambian lo que verás.

## Alcance

**Entra: todos los sitios donde sale Floki.**

| Dónde | Qué hace | ¿Se puede girar? |
| --- | --- | --- |
| Reproductor, ficha y diálogo de instrucciones | Los 118 ejercicios | Sí |
| Guarida | Posa y se prueba los accesorios | Sí, para verlos por todos lados |
| Senda | Saluda, está cansado o guiña al tocarlo | No: tocarlo ya es saludar |
| Celebraciones de movimiento y de Calma | Aúlla con la lengua fuera, o cierre sobrio | No |
| Calma: portada, preparación y sesión | Loto, respiración al ritmo exacto, tumbado | No |
| Bienvenida e inicio y final del reproductor | Acompaña | No |
| Avisos de «todavía no hay nada» | Acompaña, en pequeño | No |

Para eso hacen falta, además de los ejercicios:

- **7 animaciones propias:** reposo, cansado, guiño, aullido, loto, respiración y tumbado.
- **Las 7 expresiones**, todas con su actitud; la prueba solo tiene afinadas tres.
- **Los 5 accesorios** de la armería: pañuelo, cinta, gafas, esterilla dorada y aura. Se ven
  donde se ven hoy; en los ejercicios sigue sin llevarlos, para no tapar nada.

**No entra**

- El fondo de tundra, los bocadillos y el anillo de progreso: siguen en 2D y Floki va encima.
- El icono de la app, donde Floki no aparece (`docs/BRAND.md`).
- Cambiar textos, dosis, premios o recomendaciones.

**Sería un fracaso aunque funcione:** que en un móvil modesto el entreno vaya a tirones, que
la batería se note, que mover el dedo sobre Floki impida desplazar la página, o que un
ejercicio enseñe una técnica peor que el dibujo actual.

## Cómo hacerlo: opciones

| Opción | A favor | En contra |
| --- | --- | --- |
| **A. Modelo hecho por código**, como en la prueba | Ya existe y te gusta. Usa los datos actuales. Se retoca al momento | Acabado limitado a formas sencillas |
| B. Modelo de un artista 3D (Blender) | Mejor acabado posible | Coste y plazos ajenos; cada retoque pasa por el artista; hay que adaptar todos los movimientos a su esqueleto |
| C. Vídeos generados a partir del 3D | Va fluido en cualquier móvil | No se puede girar; 118 vídeos dentro de una app que funciona sin conexión; cada cambio obliga a regenerarlos |

**Elegida para tu aprobación: A.** La prueba ya resolvió el aspecto, y los datos de los
ejercicios se aprovechan. No cierra la puerta a B: los movimientos servirían igual.

## Qué verás

- **El mismo Floki en toda la app**, con los tamaños y sitios de ahora.
- **Desde el primer instante.** Al abrir una pantalla sale una foto del propio modelo y, en cuanto está listo, empieza a moverse. No se ve el dibujo antiguo ni
  un hueco.
- **Uno vivo por pantalla.** Si coinciden varios, se mueve el principal y los demás son fotos
  del modelo. Los de los avisos pequeños (unos 96 px) son siempre foto: a ese tamaño el
  movimiento apenas se aprecia y gastaría batería. **[propuesta]**
- **Girar**, donde la tabla dice que sí: arrastrando en horizontal. En vertical se sigue
  desplazando la página. Un botón gira un cuarto de vuelta, para quien no pueda arrastrar;
  doble toque vuelve a la vista inicial. Sin zoom. **[propuesta]**
- **Cada ejercicio abre con su mejor ángulo**, no siempre el mismo.
- **Lado izquierdo:** Floki hace el ejercicio con la otra pierna o el otro brazo y la cámara
  se coloca al lado contrario.
- **Cola:** boca arriba, en el suelo y al lado contrario de la cámara, como en la prueba. En
  las demás posturas, enroscada; se aparta igual si tapa una zona marcada.
- **Pausa y movimiento reducido:** como ahora. Con movimiento reducido se ve la postura clave,
  quieta, y se puede girar donde corresponda.
- **Sin mezclas:** el cambio llega a toda la app de una vez, cuando estén revisados los 118
  ejercicios y las demás pantallas. Hasta entonces solo existe en desarrollo. **[propuesta]**

## Los 118 ejercicios

Analizados uno a uno con los datos actuales:

| Grupo | Cuántos | Trabajo |
| --- | --- | --- |
| De perfil, sin trucos de perspectiva | 69 | Conversión automática; ajustar la separación de los lados y revisar |
| De frente, sin trucos de perspectiva | 8 | Conversión desde el plano frontal; revisar la profundidad |
| Con extremidades acortadas o giros simulados | 41 | Rehacer el movimiento en 3D, como el 90/90 |

Los 41 son 34 de frente y 7 de perfil. Además:

- **49 ejercicios usan objetos**, de 8 tipos: pared (17), banco (13), banda (10), silla (9),
  pelota (3), mancuerna (3), pesa rusa (2) y barra (1). Hay que modelarlos con el mismo
  estilo. Algunos ejercicios usan varios.
- **23 usan un encuadre cercano** (tobillo, muñeca, cuello): el modelo tiene que aguantar de
  cerca, sobre todo manos y pies.

Los **ejercicios propios** del usuario siguen usando un movimiento orientativo del catálogo,
con el mismo aviso, y por tanto también se verán en 3D.

**Revisión:** una página de desarrollo muestra cada ejercicio en 2D y 3D, en varios momentos
y ángulos. Tú das el visto bueno por tandas. El validador comprueba que la postura sea
posible, no que la técnica sea buena; para eso mandan tu revisión y las instrucciones escritas.

## Rendimiento

Medido en la prueba, en un Mac con M5 Pro: 120 imágenes por segundo, unos 0,4 s de arranque,
557 mil triángulos por imagen y 171 kB comprimidos de código. Con la malla ya
aligerada (147 mil triángulos), en el móvil del usuario (Adreno 750, con ahorro de batería):
**60 imágenes por segundo constantes** en los cuatro ejercicios, 6-9 ms por imagen y 0,3 s de
arranque. Es una gráfica de gama alta: **falta medir en un móvil modesto antes de activar**.

- Objetivo: 45 imágenes por segundo o más en tu móvil, y como mucho 150 mil triángulos por
  imagen, contando contorno y sombra.
- La malla se genera al compilar y se carga ya hecha, en vez de calcularse en el móvil.
  Presupuesto: 600 kB comprimidos. Si no cabe, se calcula en segundo plano.
- Floki está en la pantalla de inicio, así que el 3D se carga justo después de pintarla. Lo
  único que se suma al arranque es la foto de Senda (30 kB como mucho). Una vez cargado, se
  reutiliza en las demás pantallas.
- Las fotos de fábrica (una por animación propia, sin accesorios) se generan del modelo con un
  script, se guardan en el repositorio y un test avisa si se quedan antiguas. Cuando Floki
  lleva accesorios, el móvil guarda su propia foto la primera vez que lo dibuja y usa esa.
- Los ejercicios no llevan foto propia: serían 118. Lo normal es que el modelo ya esté cargado
  desde Senda; si no, se ve la de reposo mientras llega.
- En las sesiones de Calma, que son largas y con la pantalla encendida, va a 30 imágenes por
  segundo.
- No se dibuja en pausa, fuera de pantalla ni con la app en segundo plano.
- Solo hay una escena 3D viva a la vez, también al abrir un diálogo sobre otra pantalla.

**Si el móvil va justo, el modelo se aligera antes de renunciar a él:**

1. **Completo.**
2. **Ligero:** menos detalle, sin sombra y a 30 imágenes por segundo. Entra solo si el
   completo baja de 40 durante 3 segundos con la pantalla visible, y se recuerda en ese móvil.
3. **Sin 3D**, solo si no hay WebGL2, falla la carga, el sistema retira el contexto gráfico o
   el ligero baja de 20. En Calma, que ya va a 30, solo cuenta este último límite. Fuera de los ejercicios quedan las fotos del modelo. En los
   ejercicios queda el dibujo animado actual, porque ahí ver el movimiento importa más que
   el estilo. **[propuesta]**

No hay ajuste para apagarlo: el móvil elige solo y «Reducir movimiento» ya cubre a quien lo
quiera quieto.

## Cómo se construye

- **Datos.** El clip actual sigue siendo la fuente y alimenta el dibujo de respaldo. Se le
  añade una parte 3D opcional con dos formas: *conversión* (separación de rodillas, tobillos,
  codos y muñecas, apertura de pies y cámara) o *movimiento propio* (posturas con pelvis,
  tronco y puntos de apoyo de manos y pies). La tabla de arriba dice cuál toca a cada uno.
- **Cálculo de la postura** en `src/domain/mascot`, puro y sin dependencias gráficas. Alcanza
  los apoyos por cinemática inversa, para que manos y pies no patinen.
- **Dibujo** en `src/components/mascot3d`, el único sitio que conoce `three`. Una sola pieza
  sustituye a `WolfAnimation` y `FlokiIdle` en las pantallas y decide entre 3D, foto y dibujo.
- **Dibujo 2D:** se conserva solo como respaldo de los ejercicios. Sus accesorios y las
  animaciones que ya no use ninguna pantalla se borran.
- **Validación.** `content:validate` falla si falta la parte 3D de un ejercicio, si una mano o
  un pie no llega a su apoyo, si algo atraviesa el suelo o si una articulación pasa su límite.
  La exigencia de que estén los 118 se activa en la última fase.
- **Nivel de detalle recordado:** es un dato del aparato, no de la persona; no se exporta.
- **Textos** nuevos (botón de girar) en es, ca y en.
- **La prueba no se amplía:** se reescribe con tests y después se borran su página y su código.

**Pruebas:** postura y conversión con tests puros; elección entre completo, ligero, foto
y dibujo, con cada motivo de respaldo; accesorios; respiración acompasada; lado izquierdo;
pausa; movimiento reducido; accesibilidad. El entorno de tests no tiene WebGL, así que ahí los
ejercicios enseñan el dibujo y el resto, la foto; los tests actuales que buscan el dibujo fuera
de los ejercicios se adaptan.

## Fases

Cada una termina con la app entera y las comprobaciones en verde.

1. **Medir y aligerar.** Medición en tu móvil, malla ligera y ya generada. *Si no llega al
   objetivo, paramos y lo hablamos antes de convertir nada.*
2. **Base.** Datos, cálculo, dibujo, respaldo y tres ejercicios en las pantallas reales, solo
   en desarrollo: puente con marcha, 90/90 y sentadilla profunda asistida (la sentadilla de
   la prueba no existe en el catálogo). Incluye los dientes en la cara de esfuerzo.
3. **Floki en el resto de la app:** las 7 animaciones, las 7 expresiones, los 5 accesorios y
   las fotos. Revisas cada pantalla.
4. **Los 69 de perfil y los 8 de frente**, con los objetos que usan. Revisión por tandas.
5. **Los 41 por rehacer**, con sus objetos. Revisión por tandas.
6. **Activación en toda la app:** validación obligatoria, ADR 0051, `docs/BRAND.md`, guía de
   contenido, capturas del README y borrado de la prueba y del dibujo que sobre.

## Queda a criterio de quien construya

El reparto en archivos, el formato exacto de la malla, los ángulos iniciales de cámara
(sujetos a revisión) y el orden de los ejercicios dentro de cada tanda.
