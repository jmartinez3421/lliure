import { useState, type ReactNode } from 'react'
import { exerciseClips } from '@/content/animations'
import { WOLF_CLIPS } from '@/components/mascot/clips'
import {
  HIGHLIGHT_JOINTS,
  WOLF_EXPRESSIONS,
  type HighlightJoint,
  type JointAngles,
  type JointName,
  type WolfExpression,
  type WolfOutfit,
  type WolfView,
} from '@/domain/mascot/types'
import { NEUTRAL } from '@/domain/mascot/poses'
import { JOINT_LIMITS, grounded } from '@/domain/mascot/skeleton'
import { WolfAnimation } from '@/components/mascot/WolfAnimation'
import { WolfRig } from '@/components/mascot/WolfRig'
import { Select } from '@/components/ui/Select'
import { ARMORY } from '@/domain/gamification'

// Herramienta interna: solo existe en desarrollo y no se traduce.

function Chip({
  selected,
  onPress,
  children,
}: {
  selected: boolean
  onPress: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onPress}
      className={`min-h-11 rounded-full px-3 text-xs ${
        selected ? 'bg-accent-soft text-accent' : 'bg-surface-secondary'
      }`}
    >
      {children}
    </button>
  )
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <h2 className="text-xs font-semibold text-muted">{title}</h2>
      <div className="flex flex-wrap gap-1.5">{children}</div>
    </div>
  )
}

const jointsOf = (view: WolfView) =>
  Object.entries(JOINT_LIMITS[view]) as [JointName, readonly [number, number]][]

export function FlokiLabPage() {
  const [clipId, setClipId] = useState<string | undefined>(WOLF_CLIPS[0]?.id)
  const [view, setView] = useState<WolfView>('side')
  const [pose, setPose] = useState<Partial<JointAngles>>({})
  const [expression, setExpression] = useState<WolfExpression>('smirk-rebel')
  const [highlight, setHighlight] = useState<HighlightJoint[]>([])
  const [outfit, setOutfit] = useState<WolfOutfit>({})
  const [mirror, setMirror] = useState(false)
  const [scrub, setScrub] = useState<number | undefined>(undefined)

  const clip = [...WOLF_CLIPS, ...exerciseClips].find(
    (item) => item.id === clipId,
  )
  const joints = grounded(pose, view, NEUTRAL[view])

  return (
    <main className="mx-auto flex max-w-lg flex-col gap-4 p-4">
      <h1 className="text-xl font-semibold">Laboratorio de Floki</h1>
      <div data-testid="stage" className="rounded-3xl bg-surface">
        {clip ? (
          <WolfAnimation
            key={clip.id}
            clip={clip}
            progress={scrub}
            outfit={outfit}
            mirror={mirror}
            showHighlights
          />
        ) : (
          <WolfRig
            view={view}
            joints={joints}
            expression={expression}
            highlight={highlight}
            outfit={outfit}
            mirror={mirror}
          />
        )}
      </div>

      <Group title="Animación">
        <Chip selected={!clip} onPress={() => setClipId(undefined)}>
          Pose libre
        </Chip>
        {WOLF_CLIPS.map((item) => (
          <Chip
            key={item.id}
            selected={item.id === clipId}
            onPress={() => setClipId(item.id)}
          >
            {item.id}
          </Chip>
        ))}
      </Group>

      <label className="flex flex-col gap-1 text-xs">
        Ejercicio
        <Select
          value={exerciseClips.some((item) => item.id === clipId) ? clipId : ''}
          onChange={(event) => setClipId(event.target.value || undefined)}
        >
          <option value="">—</option>
          {exerciseClips.map((item) => (
            <option key={item.id} value={item.id}>
              {item.id}
            </option>
          ))}
        </Select>
      </label>

      <Group title="Accesorios y espejo">
        <Chip selected={mirror} onPress={() => setMirror(!mirror)}>
          Espejo
        </Chip>
        {ARMORY.map(({ id, slot }) =>
          slot ? (
            <Chip
              key={id}
              selected={outfit[slot] === id}
              onPress={() =>
                setOutfit({
                  ...outfit,
                  [slot]: outfit[slot] === id ? undefined : id,
                })
              }
            >
              {id}
            </Chip>
          ) : null,
        )}
      </Group>

      {clip ? (
        <label className="flex flex-col gap-1 text-xs">
          Punto del ciclo {scrub === undefined ? '(en marcha)' : scrub}
          <input
            type="range"
            min="0"
            max="1"
            step="0.01"
            value={scrub ?? 0}
            onChange={(event) => setScrub(Number(event.target.value))}
          />
          <button
            type="button"
            className="min-h-11 self-start text-accent"
            onClick={() => setScrub(undefined)}
          >
            Reproducir
          </button>
        </label>
      ) : (
        <>
          <Group title="Vista">
            {(['side', 'front'] as const).map((item) => (
              <Chip
                key={item}
                selected={item === view}
                onPress={() => setView(item)}
              >
                {item}
              </Chip>
            ))}
            <Chip selected={false} onPress={() => setPose({})}>
              Restablecer
            </Chip>
          </Group>
          <Group title="Expresión">
            {WOLF_EXPRESSIONS.map((item) => (
              <Chip
                key={item}
                selected={item === expression}
                onPress={() => setExpression(item)}
              >
                {item}
              </Chip>
            ))}
          </Group>
          <Group title="Zonas marcadas">
            {HIGHLIGHT_JOINTS.map((item) => (
              <Chip
                key={item}
                selected={highlight.includes(item)}
                onPress={() =>
                  setHighlight(
                    highlight.includes(item)
                      ? highlight.filter((joint) => joint !== item)
                      : [...highlight, item],
                  )
                }
              >
                {item}
              </Chip>
            ))}
          </Group>
          <div className="grid grid-cols-2 gap-x-4 gap-y-2">
            {jointsOf(view).map(([name, [min, max]]) => (
              <label key={name} className="flex flex-col text-xs">
                <span aria-hidden>
                  {name}: {joints[name]}
                </span>
                <input
                  type="range"
                  aria-label={name}
                  min={min}
                  max={max}
                  step={name === 'breath' ? 0.1 : 1}
                  value={joints[name]}
                  onChange={(event) =>
                    setPose({ ...pose, [name]: Number(event.target.value) })
                  }
                />
              </label>
            ))}
          </div>
          <pre className="overflow-x-auto rounded-xl bg-surface p-3 text-xs">
            {JSON.stringify(pose, null, 1)}
          </pre>
        </>
      )}
    </main>
  )
}
