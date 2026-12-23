import { useReducedMotionConfig } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { BadgeCard } from '@/components/gamification/BadgeCard'
import { FlokiBubble } from '@/components/gamification/FlokiBubble'
import { QuestRow } from '@/components/gamification/QuestRow'
import { XPBar } from '@/components/gamification/XPBar'
import { WOLF_CLIPS } from '@/components/mascot/clips'
import { WolfAnimation } from '@/components/mascot/WolfAnimation'
import { CrystalIcon, FlameIcon } from '@/components/ui/icons'
import { useFeedback } from '@/hooks/useFeedback'
import { useGamification, type FreshPractice } from '@/hooks/useGamification'

const clip = (id: string) => WOLF_CLIPS.find((item) => item.id === id)!
const HOWL = clip('floki-celebrate-howl')
const REBEL = clip('floki-idle-rebel')

/** Cuánto se ve la barra de partida antes de llenarse. */
const REVEAL_MS = 500
/** Pausa para que se apague la campana de Calma. */
const AFTER_BELL_MS = 2_000

/** Cierre de una práctica: lo que ha sumado, y nada que no sea verdad. */
export function Celebration({ practice }: { practice: FreshPractice }) {
  const { t } = useTranslation()
  const { summary, rewards, claim } = useGamification(practice)
  const reduced = useReducedMotionConfig() ?? false
  const feedback = useFeedback()
  const celebratedRef = useRef(false)
  const [revealed, setRevealed] = useState(false)
  const loaded = rewards !== undefined

  useEffect(() => {
    if (!loaded) return
    const timer = window.setTimeout(() => setRevealed(true), REVEAL_MS)
    return () => window.clearTimeout(timer)
  }, [loaded])

  // Una sola vez, aunque la valoración posterior cambie los datos.
  const effect = !rewards?.xp
    ? undefined
    : rewards.leveledUp
      ? 'levelUp'
      : rewards.unlocked.length > 0
        ? 'badge'
        : 'finish'
  const calm = practice.kind === 'calm'
  useEffect(() => {
    if (!effect || celebratedRef.current) return
    // Tras Calma ya suena la campana: se le deja sitio y se evita el ruido.
    if (calm && effect === 'finish') return
    const timer = window.setTimeout(
      () => {
        celebratedRef.current = true
        feedback({ sound: effect, haptic: 30 })
      },
      calm ? AFTER_BELL_MS : 0,
    )
    return () => window.clearTimeout(timer)
  }, [effect, calm, feedback])

  // Hueco reservado: nada salta al llegar los datos.
  if (!summary || !rewards) return <div className="min-h-96" aria-hidden />

  const won = rewards.xp > 0
  // Al subir de nivel, la barra empieza vacía en el nivel nuevo.
  const from = rewards.leveledUp
    ? { ...rewards.after, current: 0 }
    : rewards.before
  const bar = reduced || revealed ? rewards.after : from
  const line = rewards.leveledUp
    ? 'floki.celebration.line.level'
    : rewards.unlocked.length > 0
      ? 'floki.celebration.line.badge'
      : 'floki.celebration.line.done'

  return (
    <div className="flex w-full flex-col items-center gap-4 text-center">
      <WolfAnimation
        clip={won ? HOWL : REBEL}
        outfit={summary.equipped}
        className="w-full max-w-60"
      />

      {won ? (
        <>
          <div role="status" className="flex flex-col items-center gap-1">
            {rewards.leveledUp ? (
              <p className="text-2xl font-semibold text-xp-amber">
                {t('floki.celebration.level', { level: rewards.after.level })}
              </p>
            ) : null}
            <p className="text-xl font-semibold tabular-nums">
              {t('floki.celebration.xp', { value: rewards.xp })}
            </p>
            {rewards.streak.grew ? (
              <p className="flex items-center gap-1 text-sm">
                <FlameIcon className="h-4 w-4 text-streak-ember" />
                <span>
                  {t('floki.celebration.streak', {
                    count: rewards.streak.days,
                  })}
                </span>
              </p>
            ) : null}
          </div>
          <div className="w-full">
            <XPBar
              level={bar.level}
              current={bar.current}
              target={bar.target}
            />
          </div>
          <div className="w-full text-left">
            <FlokiBubble>{t(line)}</FlokiBubble>
          </div>
        </>
      ) : (
        <p className="text-sm text-muted">{t('floki.celebration.nothing')}</p>
      )}

      {rewards.unlocked.length > 0 ? (
        <section className="flex w-full flex-col gap-2">
          <h2 className="text-left text-sm font-semibold">
            {t('floki.celebration.badges')}
          </h2>
          <div className="grid grid-cols-2 gap-2">
            {rewards.unlocked.map((badge) => (
              <BadgeCard
                key={badge.id}
                title={t(badge.titleKey)}
                description={t(badge.descriptionKey)}
                unlocked
              />
            ))}
          </div>
        </section>
      ) : null}

      {rewards.quests.length > 0 ? (
        <section className="flex w-full flex-col gap-2 text-left">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold">
              {t('floki.celebration.quests')}
            </h2>
            <span className="flex items-center gap-1 text-sm font-medium text-frost-crystal">
              <CrystalIcon className="h-4 w-4" />
              <span>
                {t('floki.armory.balance', { count: summary.crystals })}
              </span>
            </span>
          </div>
          {rewards.quests.map((quest) => (
            <QuestRow
              key={quest.id}
              title={t(quest.titleKey)}
              current={quest.current}
              target={quest.target}
              reward={quest.reward}
              status={quest.status}
              onClaim={() => claim(quest.id)}
            />
          ))}
        </section>
      ) : null}
    </div>
  )
}
