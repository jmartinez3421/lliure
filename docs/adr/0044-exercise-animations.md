# ADR 0044 — Animaciones de los 118 ejercicios

- Estado: aceptado; ampliado por el ADR 0051 (parte 3D de cada clip)
- Fecha: 2026-12-23
- Amplía: ADR 0043 (Floki) y ADR 0038 (ejercicios propios)
- Origen: Fase 5 de `docs/plan_maestro_lliure_2_0_floki.md`

## Decisión

1. **Un clip por ejercicio**, con su mismo `id`, en `src/content/animations`. Son datos:
   ángulos por fotograma, sin SVG.
2. **Apoyos que no patinan.** `rig` declara qué está fijo (`anchor`) y qué manos o pies
   buscan un punto. `resolveRig` lo resuelve en cada fotograma con cinemática inversa.
3. **Lo que un perfil plano no enseña** se representa con escorzo (`thighLen`, `armLen`…),
   giro de cabeza y tronco de frente, dedos de pies y manos, utilería (pared, banco,
   banda, pesos) y un encuadre cercano para tobillos, muñecas y cuello.
4. **La parte pura vive en `src/domain/mascot`**, para que contenido y validador no
   dependan de componentes.
5. **`content:validate` rompe el build** si a un ejercicio le falta animación, sobra una,
   un ángulo es imposible en cualquier punto del ciclo, la figura atraviesa el suelo o se
   sale, o no se marca ninguna articulación del ejercicio.
6. **Fuera del arranque**: las animaciones van en su propio archivo (~39 kB) y se piden con
   `import()`. Si no cargan, quedan las instrucciones escritas.
7. **Reproductor**: Floki en el centro, en espejo para el lado izquierdo y parado en pausa;
   al lado, el tiempo y una sola pista. El resto de instrucciones, en «Ver más». En los
   descansos enseña el ejercicio siguiente.
8. **Ejercicios propios**: movimiento de referencia según región y método, con el aviso
   «Movimiento orientativo».

## Consecuencias

- Añadir un ejercicio al catálogo obliga a animarlo (ver `docs/CONTENT_GUIDE.md`).
- Los giros en el plano transversal son una aproximación: el dibujo no es 3D. Mandan las
  instrucciones escritas.
- El validador comprueba que el movimiento sea posible, no que sea técnicamente correcto:
  eso requiere revisión humana.
