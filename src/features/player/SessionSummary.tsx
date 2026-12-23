import { Button, Card } from '@heroui/react'
import { SectionTitle } from '@/components/ui/SectionTitle'
import { TactileButton } from '@/components/gamification/TactileButton'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAnalytics } from '@/hooks/useAnalytics'
import type { PostRatings } from './usePlayer'

type SessionSummaryProps = {
  onSave: (ratings: PostRatings) => Promise<void> | void
  onDone: () => void
}

function Rating({
  id,
  label,
  value,
  onChange,
}: {
  id: string
  label: string
  value: number
  onChange: (value: number) => void
}) {
  return (
    <label className="flex flex-col text-base font-semibold" htmlFor={id}>
      <span className="flex items-baseline justify-between gap-3">
        {label}
        <span aria-hidden="true" className="font-display text-xl text-accent">
          {value}
        </span>
      </span>
      <input
        id={id}
        type="range"
        min={0}
        max={10}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="w-full"
      />
    </label>
  )
}

export function SessionSummary({ onSave, onDone }: SessionSummaryProps) {
  const { t } = useTranslation()
  const track = useAnalytics()
  const [stiffness, setStiffness] = useState(0)
  const [pain, setPain] = useState(0)
  const [usefulness, setUsefulness] = useState(5)

  return (
    <Card>
      <Card.Header>
        <SectionTitle>{t('player.summary.title')}</SectionTitle>
      </Card.Header>
      <Card.Content>
        <div className="flex flex-col gap-3">
          <Rating
            id="post-stiffness"
            label={t('player.summary.stiffness')}
            value={stiffness}
            onChange={setStiffness}
          />
          <Rating
            id="post-pain"
            label={t('player.summary.pain')}
            value={pain}
            onChange={setPain}
          />
          <Rating
            id="post-usefulness"
            label={t('player.summary.usefulness')}
            value={usefulness}
            onChange={setUsefulness}
          />
          <div className="flex flex-col gap-3">
            <TactileButton
              variant="primary"
              className="w-full"
              onPress={() => {
                track({ name: 'usefulness_rated', value: usefulness })
                void Promise.resolve(
                  onSave({
                    postStiffness: stiffness,
                    postPain: pain,
                    usefulness,
                  }),
                ).then(onDone)
              }}
            >
              {t('player.save')}
            </TactileButton>
            <Button variant="ghost" className="self-center" onPress={onDone}>
              {t('player.done')}
            </Button>
          </div>
        </div>
      </Card.Content>
    </Card>
  )
}
