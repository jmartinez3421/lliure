import { Button } from '@heroui/react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { BadgeCard } from '@/components/gamification/BadgeCard'
import { SectionHeading } from '@/components/ui/SectionHeading'
import type { AchievementProgress } from '@/domain/gamification'

const PREVIEW = 4

/** Vitrina: primero lo conseguido y, después, lo que está más cerca. */
export function Badges({ badges }: { badges: AchievementProgress[] }) {
  const { t } = useTranslation()
  const [all, setAll] = useState(false)
  const closeness = (badge: AchievementProgress) =>
    badge.unlocked ? 2 : badge.current / badge.target
  const sorted = badges.toSorted((a, b) => closeness(b) - closeness(a))
  const done = badges.filter((badge) => badge.unlocked).length

  return (
    <section className="flex flex-col gap-3">
      <SectionHeading
        action={
          <span className="font-display text-lg text-tone-text tabular-nums">
            {t('floki.badges.count', { done, total: badges.length })}
          </span>
        }
      >
        {t('floki.badges.title')}
      </SectionHeading>
      <div className="grid grid-cols-2 gap-3">
        {(all ? sorted : sorted.slice(0, PREVIEW)).map((badge) => (
          <BadgeCard
            key={badge.id}
            title={t(badge.titleKey)}
            description={t(badge.descriptionKey)}
            unlocked={badge.unlocked}
            progress={t('floki.badges.progress', {
              current: badge.current,
              target: badge.target,
            })}
          />
        ))}
      </div>
      <Button
        variant="tertiary"
        className="self-center"
        aria-expanded={all}
        onPress={() => setAll(!all)}
      >
        {all ? t('floki.badges.less') : t('floki.badges.all')}
      </Button>
    </section>
  )
}
