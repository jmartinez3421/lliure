import { useState } from 'react'
import { exercisesById } from '@/content'

// Herramienta interna: solo existe en desarrollo y no se traduce.

const KEY = 'lliure.dev.review'
type Verdict = { readonly ok: boolean; readonly note: string }
type Verdicts = Readonly<Record<string, Verdict>>

function saved(): Verdicts {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}') as Verdicts
  } catch {
    return {}
  }
}

/** Lo que dice el ejercicio y qué le parece a quien revisa. */
export function ReviewVerdict({
  id,
  onNext,
}: {
  id: string
  onNext: () => void
}) {
  const [verdicts, setVerdicts] = useState(saved)
  const [note, setNote] = useState('')
  const exercise = exercisesById.get(id)
  const current = verdicts[id]

  const judge = (ok: boolean) => {
    const next = { ...verdicts, [id]: { ok, note: note.trim() } }
    setVerdicts(next)
    setNote('')
    try {
      localStorage.setItem(KEY, JSON.stringify(next))
    } catch {
      // Sin almacenamiento, el resumen dura lo que dure la página.
    }
    onNext()
  }

  const all = Object.entries(verdicts)
  const wrong = all.filter(([, { ok }]) => !ok)
  const button =
    'min-h-12 flex-1 rounded-2xl px-4 text-base font-semibold disabled:opacity-50'
  return (
    <section className="flex flex-col gap-3">
      {exercise ? (
        <>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => judge(true)}
              className={`${button} bg-accent text-accent-foreground`}
            >
              Bien
            </button>
            <button
              type="button"
              onClick={() => judge(false)}
              className={`${button} bg-surface-tertiary`}
            >
              Cambiar
            </button>
          </div>
          <label className="flex flex-col gap-1 text-sm">
            Qué cambiarías
            <textarea
              value={note}
              rows={2}
              onChange={(event) => setNote(event.target.value)}
              className="rounded-xl border-2 border-field-border bg-surface p-2 text-base"
            />
          </label>
          {current ? (
            <p className="text-sm text-muted">
              Ya revisado: {current.ok ? 'bien' : 'por cambiar'}
              {current.note ? `. ${current.note}` : ''}
            </p>
          ) : null}
          <div className="grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <h2 className="font-semibold">Instrucciones</h2>
              <ol className="list-decimal pl-5">
                {exercise.instructions.es.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ol>
            </div>
            <div>
              <h2 className="font-semibold">Errores comunes</h2>
              <ul className="list-disc pl-5">
                {exercise.commonMistakes.es.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </div>
          </div>
        </>
      ) : null}
      {all.length > 0 ? (
        <div
          data-testid="summary"
          className="rounded-2xl bg-surface p-3 text-sm select-text"
        >
          <p className="font-semibold">
            {`${all.length - wrong.length} bien, ${wrong.length} por cambiar`}
          </p>
          {wrong.map(([key, verdict]) => (
            <p key={key}>{`${key}: ${verdict.note || 'sin nota'}`}</p>
          ))}
        </div>
      ) : null}
    </section>
  )
}
