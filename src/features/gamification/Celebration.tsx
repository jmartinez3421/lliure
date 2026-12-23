import { motion, useReducedMotionConfig } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { BadgeCard } from '@/components/gamification/BadgeCard'
import { Confetti } from '@/components/gamification/Confetti'
import { FlokiBubble } from '@/components/gamification/FlokiBubble'
import { QuestRow } from '@/components/gamification/QuestRow'
import { XPBar } from '@/components/gamification/XPBar'
import { WOLF_CLIPS } from '@/components/mascot/clips'
import { TundraScene } from '@/components/mascot/TundraScene'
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

  // Si algo se dejó por molestias, el cierre es igual de amable y más sobrio.
  const hurting =
    practice.kind === 'movement' &&
    practice.log.completedItems.some((item) => item.skippedReason === 'pain')

  return (
    <div className="flex w-full flex-col gap-5 text-center">
      <section
        className={`${won ? (calm ? 'tone-aurora' : 'tone-amber') : 'tone-glacier'} block-tone relative flex flex-col items-center overflow-hidden px-4 pb-5`}
      >
        <TundraScene night={calm} />
        <WolfAnimation
          clip={won ? HOWL : REBEL}
          outfit={summary.equipped}
          className="relative w-full max-w-60"
        />
        {won ? (
          <div
            role="status"
            className="relative flex w-full flex-col items-center gap-2 rounded-3xl bg-tone-paper p-4 text-tone-deep"
          >
            {rewards.leveledUp ? (
              <p className="font-display text-2xl">
                {t('floki.celebration.level', { level: rewards.after.level })}
              </p>
            ) : null}
            <motion.p
              initial={reduced ? false : { scale: 0.6, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 320, damping: 16 }}
              className="font-display text-5xl leading-none tabular-nums"
            >
              {t('floki.celebration.xp', { value: rewards.xp })}
            </motion.p>
            {rewards.streak.grew ? (
              <p className="tone-ember flex items-center gap-1.5 font-display text-lg text-tone-deep">
                <FlameIcon className="tone-icon size-7" />
                <span>
                  {t('floki.celebration.streak', {
                    count: rewards.streak.days,
                  })}
                </span>
              </p>
            ) : null}
          </div>
        ) : (
          <p className="relative rounded-3xl bg-tone-paper p-4 text-base font-medium text-tone-deep">
            {t('floki.celebration.nothing')}
          </p>
        )}
        {won && !hurting ? <Confetti /> : null}
      </section>

      {won ? (
        <>
          <div className="panel w-full p-4 text-left">
            <XPBar
              level={bar.level}
              current={bar.current}
              target={bar.target}
            />
          </div>
          <div className="w-full pl-2 text-left">
            <FlokiBubble>{t(line)}</FlokiBubble>
          </div>
        </>
      ) : null}

      {rewards.unlocked.length > 0 ? (
        <section className="flex w-full flex-col gap-2">
          <h2 className="text-left text-xl">{t('floki.celebration.badges')}</h2>
          <div className="grid grid-cols-2 gap-3">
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
        <section className="panel flex w-full flex-col gap-4 p-4 text-left">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xl">{t('floki.celebration.quests')}</h2>
            <span className="flex shrink-0 items-center gap-1 whitespace-nowrap font-display text-base text-frost-crystal">
              <CrystalIcon className="tone-glacier tone-icon size-5" />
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
