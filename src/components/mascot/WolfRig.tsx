import type { Ref } from 'react'
import { ART, COLOR, LAYERS } from './art'
import { Aura, HeadAccessory, NeckAccessory } from './accessories'
import { WolfFace } from './face'
import type {
  HighlightJoint,
  JointAngles,
  WolfExpression,
  WolfOutfit,
  WolfView,
} from './pose-types'
import { boneTransform, shadowOf } from './apply-pose'
import { GROUND_Y, STAGE, solveSkeleton, type BoneId } from './skeleton'

type WolfRigProps = {
  view: WolfView
  joints: JointAngles
  expression?: WolfExpression
  /** Zonas que se trabajan: se marcan con un anillo del color de acento. */
  highlight?: readonly HighlightJoint[]
  outfit?: WolfOutfit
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
  outfit = {},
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
  const golden = outfit.mat === 'golden-mat'

  return (
    <svg
      ref={ref}
      viewBox={`0 0 ${STAGE} ${STAGE}`}
      className={className}
      {...(label
        ? { role: 'img', 'aria-label': label }
        : { 'aria-hidden': true })}
    >
      <g
        data-mirror={mirror || undefined}
        transform={mirror ? `translate(${STAGE} 0) scale(-1 1)` : undefined}
      >
        {outfit.aura ? (
          <g {...at('chest')}>
            <Aura id={outfit.aura} />
          </g>
        ) : null}

        <rect
          data-accessory={golden ? outfit.mat : undefined}
          x="22"
          y={GROUND_Y - 9}
          width={STAGE - 44}
          height="20"
          rx="10"
          fill={golden ? COLOR.gold : 'var(--surface-tertiary)'}
        />
        <ellipse
          data-shadow
          cx={shadow.cx}
          rx={shadow.rx}
          cy={GROUND_Y}
          ry="6"
          fill={COLOR.line}
          opacity="0.22"
        />

        {LAYERS[view].map(({ bones, far, blend }) => (
          <g key={bones.join()} fill={far ? COLOR.furFar : COLOR.fur}>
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
                {bone === 'head' ? (
                  <>
                    <WolfFace view={view} expression={expression} />
                    {outfit.head ? (
                      <HeadAccessory id={outfit.head} view={view} />
                    ) : null}
                  </>
                ) : null}
              </g>
            ))}
            {bones.includes('neck') && outfit.neck ? (
              <g {...at('neck')}>
                <NeckAccessory id={outfit.neck} view={view} />
              </g>
            ) : null}
          </g>
        ))}

        <g fill="var(--accent)" stroke="var(--accent)" strokeWidth="3">
          {highlight.flatMap((joint) =>
            skeleton.highlights[joint].map((point, index) => (
              <circle
                key={`${joint}:${index}`}
                data-highlight={`${joint}:${index}`}
                cx={point.x}
                cy={point.y}
                r="17"
                fillOpacity="0.2"
              />
            )),
          )}
        </g>
      </g>
    </svg>
  )
}
