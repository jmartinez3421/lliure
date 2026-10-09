import { Button, Card } from '@heroui/react'
import { SectionTitle } from '@/components/ui/SectionTitle'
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
    <label
      className="flex items-center justify-between gap-3 text-sm"
      htmlFor={id}
    >
      <span>{label}</span>
      <input
        id={id}
        type="range"
        min={0}
        max={10}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="w-40"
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
          <div className="flex gap-2">
            <Button
              variant="primary"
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
            </Button>
            <Button variant="tertiary" onPress={onDone}>
              {t('player.done')}
            </Button>
          </div>
        </div>
      </Card.Content>
    </Card>
  )
}
