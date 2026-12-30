# Changelog

Todas las versiones relevantes de Lliure.

## 2.2.0 — 2026-12-30

- **Movilidad de hoy, con hilo** (ADR 0053): cada día manda una zona (cadera, piernas, espalda…) y la
  sesión va de moverse a estirar, usar el rango y respirar. Fuera cargas, planchas y ejercicios
  sueltos de dedos o antebrazo. «Ajustar» deja elegir la zona y «Otra opción» ofrece otras dos.
- **Estiramientos de hoy**: tarjeta nueva en Senda, solo posturas y respiración, de 5, 8 o 12 minutos.
  Si ese día hay deporte, avisa de dejarla para después.
- **Minutos por zona**: la tarjeta dice cuánto has estirado esa zona esta semana.
- **18 estiramientos nuevos** con Floki en 3D: paloma, rana, lagarto, mariposa, medio spagat, esfinge,
  cachorro… y cuatro rutinas de elasticidad en la biblioteca.
- **Contracción-relajación** en una postura por sesión a partir de nivel intermedio.
- Los días libres ya no se quedan en «recuperación» y, de noche, una agenda ya pasada no pide calentar.

## 2.1.1 — 2026-12-28

- **Controles del entreno siempre a la vista**: anterior, pausa y saltar van fijos abajo, y Floki,
  el cronómetro y los textos se ajustan al alto del móvil. «Abandonar» pasa a la cabecera.
- **Floki hace también los bloques genéricos** de las rutinas («Raise», «Sostén 90/90», «Child’s
  pose lateral»…), que salían sin animación en 27 de las 50. El movimiento es orientativo.
- **Versión web instalable** (ADR 0052): en iPhone se añade a la pantalla de inicio desde Safari y
  funciona sin conexión.

## 2.1.0 — 2026-12-24

- **Floki en 3D** en toda la app (ADR 0051): los 118 ejercicios, Senda, Calma, la Guarida y las
  celebraciones. En los ejercicios y la Guarida se puede girar.
- **Accesorios rediseñados:** bandana de montaña, cinta ninja, gafas de nieve y halo.
- En móviles sin 3D, los ejercicios siguen con el dibujo animado y el resto enseña una foto.
- **Técnica corregida en el dibujo** de diez ejercicios, entre ellos el dead bug, que ahora alterna
  los dos lados, y la eversión de tobillo, cuya banda ya ofrece resistencia.
- **Sentadilla española:** las instrucciones piden la espalda recta, no apoyada.

## 2.0.0 — 2026-12-23

Proyecto «Floki» (ADR 0040–0050).

- **Floki**: un lobo dibujado y animado que te recibe, hace los 118 ejercicios en el
  reproductor y las fichas, y celebra contigo. Con movimiento reducido se queda quieto.
- **Cuatro destinos**: Senda, Calma, Explorar y Guarida. Las rutas anteriores redirigen.
- **Entrada simple**: onboarding de tres pasos y check-in de un toque.
- **Juego sin castigos**: XP, 20 niveles, racha con escudos, misiones diarias, 20 insignias y
  armería con cristales. Saltar por dolor no penaliza.
- **Calma**: cinco respiraciones, siete meditaciones guiadas y temporizador, con sonido
  generado en el dispositivo. Sustituye a la respiración guiada y conserva su historial.
- **Nuevo aspecto**: un color por destino y tipo de contenido, botones y tarjetas con relieve,
  titulares redondos y Floki en escena. Senda es un camino; Calma y Explorar, carruseles.
- **Icono nuevo**: flor y cumbre, con versión monocroma para los iconos temáticos de Android y
  pantalla de arranque en claro y oscuro.
- **Entrenos que no se repiten**: un núcleo de tu objetivo se mantiene y el resto cambia cada
  día. Pedir 10 o 20 minutos da esos minutos, y «Ajustar» manda sobre tu duración habitual.
- **50 rutinas** con duración, orden y material reales; cinco nuevas: pie y tobillo, rodilla,
  tronco, espalda alta y aterrizajes. Los programas largos acaban con semana de descarga.
- **Más prudencia**: técnica según tu nivel y sin saltos dos días seguidos ni con cansancio.
- **Sonidos de juego**: ejercicios, descansos, cuenta atrás, misiones, compras, insignias y
  niveles. Se apagan con «Sonido» en Ajustes.
- **Recordatorios** con la voz de Floki.
- **Datos**: Dexie v15 y exportación v4 (se siguen importando copias anteriores).
- **Correcciones**: los ajustes de objetivo semanal, silencio y movimiento reducido se
  perdían al leerlos; reanudar una sesión olvidaba lo ya hecho; el informe de diagnóstico
  indicaba una versión fija; Explorar mostraba claves sin traducir; las pantallas se abrían a
  medio desplazar.

## 1.2.5 — 2026-11-14

- **Confirmación común**: todas las acciones destructivas se confirman en un único modal
  centrado por encima de cualquier panel, con título, mensaje y etiquetas propios de cada
  contexto. Bloquea el doble envío y se descarta con «Cancelar».
- **Más borrados protegidos**: las categorías de datos, la analítica local, las sesiones y
  evaluaciones del historial, los presets de respiración, las restricciones y los
  recordatorios piden confirmación antes de borrar.
- **Salir de una sesión**: abandonar el entreno o terminar la respiración usa el mismo
  modal con estado de aviso (ámbar), explicando que se guarda el progreso parcial.

## 1.2.4 — 2026-11-13

- **Detalle de rutina propia**: el CTA «Empezar sesión» ocupa todo el ancho.
- **Acciones en panel lateral**: «Editar» y «Eliminar» se mueven a un menú que se abre
  desde un botón de hamburguesa junto al favorito; la eliminación pide confirmación
  dentro del panel y avisa de que las sesiones ya registradas no cambian.

## 1.2.3 — 2026-11-13

- **Tarjeta de rutina principal de Hoy**: desaparecen el chip «Tengo 5 min» y el chip de
  minutos (repetía la descripción); el CTA «Iniciar rutina» ocupa todo el ancho.
- **Ver los ejercicios sin salir de Hoy**: un botón bajo el CTA despliega la lista en la
  propia tarjeta, con nombre y dosis; cada ejercicio abre sus instrucciones y el
  desplegable se cierra al iniciar la sesión o al abrir cualquier hoja. La lista se
  comparte con la hoja «¿Por qué esta sesión?» (`ExerciseList`).
- **Título por propósito**: las rutinas generadas dejan de repetir «Rutina principal» y
  se titulan «Preparación para tu sesión» o «Recuperación y movilidad» según la agenda.
- **Ajustes en hoja inferior**: duración y foco se aplican en vivo desde una hoja, con
  «Hecho», «Usar mi duración habitual» para volver atrás y «Recalcular con mis datos».
  La hoja se cierra al aplicar y desaparece la confirmación intermedia del recálculo.

## 1.2.2 — 2026-11-13

- **Constructor de rutinas simplificado**: los filtros de ejercicios pasan a una hoja
  inferior como en la biblioteca (con resumen, contador y pie «Ver N»); los resultados
  y los elementos usan superficies redondeadas sin borde y botones de la app; «Crear
  ejercicio propio» solo aparece mientras se busca; y se retiran **Descanso**,
  **Tempo** y **RPE** (las rutinas propias usan el descanso del perfil y la estimación
  lo tiene en cuenta).
- Los filtros compartidos (`FilterChip`, `FilterGroup`) dejan de usar borde y pasan a
  superficies, también en la biblioteca.
- **Listas de rutinas y ejercicios como tarjetas**: `ListRow` gana `variant="card"` y las
  dos listas (y «Tus rutinas» en Hoy) pasan a superficies redondeadas compactas, con más
  separación entre elementos y sin separadores ni chevron; la estrella de favorito queda
  en la esquina superior derecha.
- **Hoy**: el acceso a **Respirar** pasa a tarjeta de superficie con el icono de ondas a
  la izquierda (el mismo de Evolución en Progreso).
- **Navegación inferior**: la cápsula ajusta su ancho al de los cinco botones (mínimo
  56 px cada uno) y el indicador activo ocupa el ancho del ítem, con su radio
  concéntrico al de la cápsula en los extremos.
- **Cabecera**: el botón de atrás usa un chevron estilo iOS, alineado con el título.
- **Progreso**: los tabs de Evolución usan el mismo segmento redondeado que Tendencias y
  Rutinas.

## 1.2.1 — 2026-11-12

- **Acabado de controles y superficies**: buscador de 44 px con padding interior
  equilibrado (el icono ya no suma su propio margen), `Select` con flecha triangular
  rellena de esquinas redondeadas y el mismo margen interior que el texto.
- **Filtros como hoja inferior**: el drawer de la biblioteca se abre desde abajo (asa,
  esquinas superiores redondeadas, pie fijo con safe-area) en lugar de quedar anclado a
  la izquierda.
- **Pestañas coherentes**: las de Progreso pasan a pastilla completa, como las de
  Rutinas, y las de Rutinas quedan más compactas.
- **Onboarding plano y redondeado**: las tarjetas usan `bg-surface` sin borde, el
  buscador de deportes reutiliza `SearchField` y los controles (días, descansos,
  frecuencia, radios e inputs) dejan el borde por fondos suaves.
- **Inputs unificados**: `TextField`, `TextArea` y `NumberInput` pasan a compartir el
  estilo de `Select` (radio 12 px, borde `field-border`, fondo `surface`, mismo padding
  y foco) y sustituyen los inputs sueltos de Perfil, Hoy, Progreso, Rutinas, Respirar,
  Datos y Onboarding.

## 1.2.0 — 2026-11-12

- **Instrucciones a un toque**: en los resúmenes de rutina (**Hoy** y detalle de rutina) cada
  ejercicio es **pulsable** y abre un **diálogo** con sus instrucciones, claves, errores
  frecuentes y señales de parada sin salir de la pantalla; en Hoy, además, **«Ver todos»**
  despliega la rutina completa. Componente reutilizable
  (`components/ui/ExerciseInstructions` + `ExerciseInstructionsDialog`).

- **Más sensibilidad y cambios visibles**: la recomendación responde a más señales del
  check-in — la **rigidez general** ahora prioriza movilidad/estiramiento (antes no influía) y
  la **fatiga** modera la sesión desde el nivel 4 (política recom. v3.2.0, seguridad v1.1.0) —
  y muestra, **bajo demanda** («Ver cambios»), qué cambió respecto al cálculo anterior: estado,
  duración, ejercicios añadidos/quitados y métodos excluidos.

- **Filtro suave por zona dolorida** (ADR 0035): si marcas zonas con dolor, se **excluyen ese
  día** los ejercicios **balísticos/de impacto** (saltos, aterrizajes, cambios de dirección,
  sprints, golpeos) que cargan esas zonas —p. ej. marcar «rodilla» evita saltos y cambios de
  dirección—, sin dejar de trabajar la zona de forma suave.

- **Recalcular la rutina desde Hoy**: botón «Recalcular» con confirmación en la tarjeta de
  recomendación que relee el check-in y las sesiones y refresca la hora para volver a calcular
  la rutina principal con el estado más reciente.

- **La rutina diaria complementa al programa**: cuando hay un programa activo, la
  recomendación de Hoy **modera las regiones que ese programa ya trabaja** (señal de
  complemento) para dar prioridad al resto del cuerpo, con un motivo explicable.

- **Programa activo en Hoy**: si hay una inscripción, la pantalla Hoy muestra una tarjeta con
  el programa, la **semana/foco** actual, la **siguiente rutina** a un toque y un enlace a
  «Ver programa». Así se accede a las rutinas del programa sin salir de Hoy.

- **Accesibilidad, rendimiento y robustez** (ADR 0034): **code-splitting por ruta**
  (`React.lazy` + `Suspense`) que baja el bundle inicial de ~573 kB a **~388 kB** (gzip ~98 kB)
  y elimina el aviso de chunk > 500 kB; **movimiento reducido persistido**
  (`AppSettings.reducedMotion`, Dexie **v12**) además de `prefers-reduced-motion`; fallback de
  carga accesible; prueba de robustez con **1.500 sesiones** en IndexedDB.

- **Analítica local y observabilidad** (ADR 0033): `AnalyticsProvider` inyectable sin estado
  de módulo (consentimiento **off por defecto**); eventos mínimos persistidos y **saneados**
  en `analyticsEvents` (esquema Dexie **v11**) solo con consentimiento; **vista local** en
  `/data` (elegidos/completados/abandonados, sustituciones, utilidad) con **exportar** y
  **borrar**; **informe de diagnóstico** sin datos personales. Sin proveedor, la app funciona
  igual (no-op).

- **Gestión y portabilidad de datos** (ADR 0032): pantalla **Datos y privacidad** (`/data`)
  para exportar (JSON y CSV de sesiones/evaluaciones), **previsualizar e importar**
  (reemplazar o **fusionar**), **borrar por categoría**, **reset total** y ver uso/versión. El
  export incluye `reminders`; se valida **antes** de escribir (un archivo corrupto no toca la
  base) y `toAppSettings` conserva todos los campos.

- **Respiración integrada** (ADR 0031): la sesión de respiración se **restaura** tras
  background/cierre (esquema Dexie **v10**, `ActiveBreathingStore`); aviso de parada
  (mareo/molestia/falta de aire); **animación opcional** (se puede seguir con fase,
  temporizador y guía sonora/háptica, sin mirar la pantalla).

- **Adherencia, hábitos y recordatorios** (ADR 0030): objetivo semanal flexible (sesiones o
  minutos) con control en Ajustes (migración Dexie **v9**); constancia **compasiva** sin reset
  punitivo; resumen semanal con una acción concreta; sugerencia de acortar la sesión si se
  salta mucho; recordatorios con **franja de silencio** y categorías desactivables.

- **Evaluaciones y progreso útil** (ADR 0029): evaluaciones clasificadas por región/capacidad/
  deporte; las tendencias **no mezclan versiones** de protocolo; se separan planificado/
  ejecutado/tolerancia/utilidad; **insights descriptivos** con los datos que los justifican;
  el gráfico de check-ins tiene rango 7/30/90/todo (con agregación semanal) y el historial
  pagina; CTA de **evaluación inicial** como flujo de retorno.

- **Planes de varias semanas** (ADR 0028): programas declarativos que referencian rutinas
  existentes (tobillo, overhead, cadera, mañana/noche, viaje), con elegibilidad por
  deporte/equipo/objetivo; inscripción persistida (esquema Dexie **v8**); progreso
  **recalculado desde sesiones realizadas** (las semanas incompletas no penalizan); pantalla
  `/programs` con semana/foco/siguiente paso, pausar/reanudar/salir (sin borrar rutinas ni
  historial); validación de contenido y export/import.

- **Motor de recomendación v2** (ADR 0027): política centralizada (v3.0.0) sin constantes
  dispersas; pipeline explícito; señales de **nivel**, **temporada** y **tolerancia
  histórica** (ejercicios saltados recurrentemente); **traza de scoring** explicable
  (`CandidateTrace`) sin mostrar números; composición ordenada por fase de sesión; exclusión
  de duplicados documentados; `planDay` y Hoy comparten `baselineCheckIn`. Golden e
  invariantes (determinismo, sin duplicados, equipo, restricciones, duración) por test.

- **Higiene del catálogo** (ADR 0026): duplicados documentados con `Exercise.duplicateOf`
  (ocultos en la biblioteca, resolubles por id/slug), validadores de grafo en `content:validate`
  (duplicados sin marcar, ciclos de progresión, colisión de alias) —que destaparon y corrigieron
  un ciclo real— y **documentación del catálogo autogenerada** (`docs/CATALOG.md`, `content:docs`)
  con cobertura de metadatos, protegida por un test contra la deriva.

- **Tema claro/oscuro/sistema, estados defensivos y Hoy más claro** (ADR 0025): tema claro con
  contraste AA verificado por test y control en Ajustes; esqueletos de carga en las pantallas
  clave (nunca `null` visible); la recomendación de Hoy es una tarjeta compacta con contexto
  («Adaptado por»), 2–3 motivos, previsualización de ejercicios y una sola acción primaria;
  indicador de serie en el reproductor; filtros avanzados agrupados en la biblioteca.

- **Check-in de baja fricción y restricciones** (ADR 0024): check-in en dos
  niveles (rápido + ampliado opcional con energía, recuperación y rigidez/agujetas
  por zona; «prefiero no responder»), y gestión de **restricciones temporales por
  zona** (motivo no clínico, estrategia evitar/reducir y caducidad) desde Perfil.
  El motor aplica solo restricciones vigentes (`avoid` excluye la zona; `reduce`
  limita métodos intensos) y modera la sesión con energía/recuperación bajas.
  Migración Dexie **v7**.

- **Integridad del registro de sesión** (ADR 0023): el reproductor registra la
  ejecución real (por serie, lado y tiempo) en lugar de marcar todo como completado.
  Diferencia completar, saltar, sustituir y terminar antes; el historial muestra
  sesiones parciales; las métricas y la carga reciente del motor usan el volumen
  realmente completado (un salto ya no cuenta como adherencia). Migración Dexie
  **v6** que marca los logs antiguos como `legacy-assumed` sin reescribirlos.

- **Respiración guiada**: nueva sección con tres modos fijos (**box breathing**,
  **4-7-8** y **respiración de relajación**) y un modo **personalizable** con
  presets guardables. Reutiliza el reproductor (temporizador, play/pausa,
  progreso, animación, háptica/sonido), guarda sesiones completas o parciales
  (tipo, preset, fecha, minutos y ciclos) en el esquema Dexie **v5** y muestra
  una gráfica de minutos por día navegable por **7/30/90 días e histórico**.

## 1.1.0 — 2026-10-09

**Multideporte.** La app pasa de estar centrada en CrossFit, kickboxing, MMA y
montaña a un catálogo dirigido por datos de **~36 deportes**.

Incluye:

- **Catálogo de deportes** (`src/domain/sports/catalog.ts`) con demandas por
  región y capacidad, acciones dominantes, tipos de sesión, señales de carga,
  prioridades y reglas previas; añadir un deporte no toca el motor.
- **Selección multideporte** (`UserSportProfile[]`) con prioridad, nivel,
  frecuencia, días, temporada, lado dominante y próxima sesión; fusión ponderada
  de demandas y **migración idempotente** del perfil V1 (esquema Dexie **v4**).
- **Motor multideporte** con scoring configurable (`weights.ts`), contexto de
  recomendación con readiness regional (rigidez/agujetas) y banderas de dolor
  tipadas, y planes universales y por familia.
- **Progresión** de una sola variable con respuesta diferida a 24 h.
- **Analítica local opt-in** sin datos sensibles (ADR 0021).
- **Contenido ampliado** a **94 ejercicios**, **40 rutinas** y **11 evaluaciones**
  (validado en build; antes 40/13/9).

## 1.0.0 — 2026-10-09

Primera versión estable (MVP): app de movilidad y estiramientos para CrossFit, kickboxing,
MMA y montaña. Mobile-first, offline-first y Android (Capacitor).

Incluye:

- **Onboarding** guiado y editable: deportes, **organizador semanal** (qué entreno se hace
  cada día: Lun–Dom), objetivos, equipo, zonas sensibles, preferencias (duración de sesión y
  **descanso entre series**) y evaluación opcional; plan inicial explicable.
- **Hoy**: saludo, métricas de la semana, **plan del día planificado por algoritmo**
  (analiza la actividad de hoy y la carga reciente) y **check-in diario persistido** con motor
  de recomendación determinista y explicable (semáforo, alternativas etiquetadas según su
  diferencia real con la principal, y exclusiones).
- **Reproductor**: temporizador fiel a la dosis (un paso por serie y lado), **descansos
  configurables** (5/10/15/20 s; 5 s por defecto) entre series y ejercicios, saltables; lados,
  sustitución, pausa/salto, persistencia/restauración de la sesión activa y resumen con
  `SessionLog`.
- **Biblioteca**: **40 ejercicios** trilingües con búsqueda, filtros por región/método/equipo,
  detalle, favoritos y recursos externos **enlazados** (no redistribuidos).
- **Rutinas**: **13 plantillas** + rutinas propias, con constructor (dosis/duración) y ejecución.
- **Progreso**: adherencia, minutos por zona/método, evaluaciones con tendencias, seguimiento
  a 24 h y **evolución de check-ins** (ejes, tendencia y tooltips).
- **Recordatorios** locales (mañana/noche/evaluación), con permiso solicitado solo al activar.
- **Diseño**: tema oscuro, degradados de marca y animaciones (Framer Motion) respetando
  `prefers-reduced-motion`.
- **Calidad**: i18n español/catalán/inglés, accesibilidad (axe), offline, Android (`minSdk 24`,
  `targetSdk 36`), APK/AAB firmados, `content:validate`, tests y cobertura.
- **Persistencia** Dexie con export/import local y migración de exports antiguos.

Limitaciones conocidas:

- Contenido **trilingüe**: cualquier ejercicio, rutina o evaluación debe incluir es/ca/en;
  `content:validate` lo exige y rompe el build si falta alguno.
- Los **recursos externos** se enlazan, no se redistribuyen.
- Las notificaciones programadas solo funcionan en Android (en web no hay servidor).
- El **keystore de release** (`android/lliure-release.jks`) queda fuera del repo: hay que
  respaldarlo para poder publicar actualizaciones de la app.
