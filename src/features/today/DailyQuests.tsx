import { useTranslation } from 'react-i18next'
import { QuestRow } from '@/components/gamification/QuestRow'
import type { DailyQuest } from '@/domain/gamification'

type DailyQuestsProps = {
  quests: DailyQuest[]
  onClaim: (questId: string) => void
}

/** Las tres misiones del día, con su avance y la recogida de cristales. */
export function DailyQuests({ quests, onClaim }: DailyQuestsProps) {
  const { t } = useTranslation()
  return (
    <section aria-labelledby="daily-quests" className="flex flex-col gap-2">
      <h2
        id="daily-quests"
        className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted"
      >
        {t('gamification.questsTitle')}
      </h2>
      {quests.map((quest) => (
        <QuestRow
          key={quest.id}
          title={t(quest.titleKey)}
          current={quest.current}
          target={quest.target}
          reward={quest.reward}
          status={quest.status}
          onClaim={() => onClaim(quest.id)}
        />
      ))}
    </section>
  )
}
