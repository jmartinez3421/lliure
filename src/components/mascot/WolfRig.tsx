import type { Ref } from 'react'
import { ART, COLOR, layersFor } from './art'
import { SceneBack, Weight } from './scene'
import { WolfFace } from './face'
import type {
  HighlightJoint,
  JointAngles,
  SceneProp,
  WolfExpression,
  WolfView,
} from '@/domain/mascot/types'
import { bandEnds, boneTransform, shadowOf } from './apply-pose'
import {
  GROUND_Y,
  STAGE,
  solveSkeleton,
  type BoneId,
} from '@/domain/mascot/skeleton'

type WolfRigProps = {
  view: WolfView
  joints: JointAngles
  expression?: WolfExpression
  /** Zonas que se trabajan: se marcan con un anillo del color de acento. */
  highlight?: readonly HighlightJoint[]
  /** Paredes, bancos, bandas y pesos del ejercicio. */
  scene?: readonly SceneProp[]
  /** Encuadre: centro y lado del cuadrado visible. */
  camera?: readonly [x: number, y: number, size: number]
  /** Brazos por delante de la cabeza. */
  armsOver?: boolean
  /** Cambia de lado con el mismo dibujo. */
  mirror?: boolean
  /** Nombre accesible; sin él, el dibujo es decorativo. */
  label?: string
  className?: string
  ref?: Ref<SVGSVGElement>
}

/**
 * Floki: un único dibujo articulado. Cada hueso lleva `data-bone`, de modo que
 * la animación mueve los huesos sin volver a renderizar (ver `applyPose`).
 */
export function WolfRig({
  view,
  joints,
  expression = 'smirk-rebel',
  highlight = [],
  scene = [],
  camera,
  armsOver = false,
  mirror = false,
  label,
  className,
  ref,
}: WolfRigProps) {
  const skeleton = solveSkeleton(joints, view)
  const at = (bone: BoneId) => ({
    'data-bone': bone,
    transform: boneTransform(bone, skeleton, joints),
  })
  const shadow = shadowOf(skeleton)
  const [cx, cy, size] = camera ?? [STAGE / 2, STAGE / 2, STAGE]
  // En espejo, el encuadre también cambia de lado.
  const left = (mirror ? STAGE - cx : cx) - size / 2
  // En primer plano, el anillo no debe tapar la articulación.
  const ring = 17 * Math.min(1, size / 280)

  return (
    <svg
      ref={ref}
      viewBox={`${left} ${cy - size / 2} ${size} ${size}`}
      className={className}
      {...(label
        ? { role: 'img', 'aria-label': label }
        : { 'aria-hidden': true })}
    >
      <g
        data-mirror={mirror || undefined}
        transform={mirror ? `translate(${STAGE} 0) scale(-1 1)` : undefined}
      >
        <rect
          x="22"
          y={GROUND_Y - 9}
          width={STAGE - 44}
          height="20"
          rx="10"
          fill="var(--surface-tertiary)"
        />
        {scene.length > 0 ? <SceneBack scene={scene} /> : null}
        <ellipse
          data-shadow
          cx={shadow.cx}
          rx={shadow.rx}
          cy={GROUND_Y}
          ry="6"
          fill={COLOR.line}
          opacity="0.22"
        />

        {layersFor(view, armsOver).map(({ bones, far, blend }) => (
          <g key={bones.join()} fill={far ? COLOR.snowFar : COLOR.snow}>
            <g
              fill={COLOR.line}
              stroke={COLOR.line}
              strokeWidth="5"
              strokeLinejoin="round"
            >
              {bones.map((bone) => (
                <g key={bone} {...at(bone)}>
                  {ART[view][bone]?.shape}
                </g>
              ))}
            </g>
            {bones.map((bone) => (
              <g key={bone} {...at(bone)}>
                {ART[view][bone]?.shape}
              </g>
            ))}
            {blend ? <g {...at(blend.bone)}>{blend.shape}</g> : null}
            {bones.map((bone) => (
              <g key={bone} {...at(bone)}>
                {ART[view][bone]?.detail}
              </g>
            ))}
            {bones.includes('head') ? (
              <g {...at('face')}>
                <WolfFace view={view} expression={expression} />
              </g>
            ) : null}
          </g>
        ))}

        {scene.map((prop, index) =>
          prop.kind === 'dumbbell' || prop.kind === 'kettlebell' ? (
            <g key={index} {...at(`paw${prop.side}`)}>
              <Weight kind={prop.kind} />
            </g>
          ) : prop.kind === 'band' ? (
            <line
              key={index}
              data-band={index}
              {...bandEnds(prop, skeleton)}
              stroke="var(--brand-secondary)"
              strokeWidth="6"
              strokeLinecap="round"
            />
          ) : null,
        )}

        <g fill="var(--accent)" stroke="var(--accent)" strokeWidth="3">
          {highlight.flatMap((joint) =>
            skeleton.highlights[joint].map((point, index) => (
              <circle
                key={`${joint}:${index}`}
                data-highlight={`${joint}:${index}`}
                cx={point.x}
                cy={point.y}
                r={ring}
                fillOpacity="0.2"
              />
            )),
          )}
        </g>
      </g>
    </svg>
  )
}
