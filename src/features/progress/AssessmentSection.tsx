import { Button, Card } from '@heroui/react'
import { ConfirmActionDialog } from '@/components/ui/ConfirmActionDialog'
import { NumberInput } from '@/components/ui/NumberInput'
import { SectionTitle } from '@/components/ui/SectionTitle'
import { Select } from '@/components/ui/Select'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useRepositoriesOrNull } from '@/app/providers/persistence'
import { assessments as protocolList } from '@/content'
import type { AssessmentResult } from '@/domain/assessment/types'
import { assessmentTrends } from '@/domain/progress/metrics'
import type { SupportedLocale } from '@/domain/shared/locales'
import { localize } from '@/domain/shared/localized'
import { newId } from '@/lib/id'

type AssessmentSectionProps = {
  results: AssessmentResult[]
  onChanged: () => void
  /** Ids de protocolos sugeridos según los deportes del usuario. */
  suggestedIds?: string[]
}

export function AssessmentSection({
  results,
  onChanged,
  suggestedIds = [],
}: AssessmentSectionProps) {
  const { t, i18n } = useTranslation()
  const locale = (i18n.resolvedLanguage ?? 'es') as SupportedLocale
  const repositories = useRepositoriesOrNull()

  const [showForm, setShowForm] = useState(false)
  const [protocolId, setProtocolId] = useState(protocolList[0]?.id ?? '')
  const [side, setSide] = useState<'left' | 'right'>('left')
  const [value, setValue] = useState(0)
  const [pain, setPain] = useState(0)
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null)

  const protocol = protocolList.find((item) => item.id === protocolId)
  const trends = assessmentTrends(results)
  const sorted = [...results].sort((a, b) =>
    b.performedAt.localeCompare(a.performedAt),
  )

  async function save() {
    if (!repositories || !protocol) return
    const result: AssessmentResult = {
      id: newId(),
      protocolId: protocol.id,
      protocolVersion: protocol.version,
      performedAt: new Date().toISOString(),
      side: protocol.sides === 'both' ? side : undefined,
      value,
      unit: protocol.unit,
      pain,
      warmedUp: false,
    }
    await repositories.assessments.save(result).catch(() => undefined)
    setShowForm(false)
    setValue(0)
    setPain(0)
    onChanged()
  }

  async function remove(id: string) {
    if (!repositories) return
    await repositories.assessments.remove(id).catch(() => undefined)
    onChanged()
  }

  function protocolName(id: string): string {
    const found = protocolList.find((item) => item.id === id)
    return found ? localize(found.name, locale) : id
  }

  function regionsOf(id: string): string[] {
    return protocolList.find((item) => item.id === id)?.regions ?? []
  }

  return (
    <Card>
      <Card.Header>
        <div className="flex w-full items-center justify-between gap-2">
          <SectionTitle>{t('progress.assessments.title')}</SectionTitle>
          <Button
            size="sm"
            variant="secondary"
            onPress={() => setShowForm((current) => !current)}
          >
            {t('progress.assessments.add')}
          </Button>
        </div>
      </Card.Header>
      <Card.Content>
        <div className="flex flex-col gap-3">
          {suggestedIds.length > 0 ? (
            <div className="flex flex-col gap-1">
              <span className="text-xs text-muted">
                {t('progress.assessments.suggested')}
              </span>
              <div className="flex flex-wrap gap-2">
                {suggestedIds.map((id) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      setProtocolId(id)
                      setShowForm(true)
                    }}
                    className="min-h-9 rounded-full border border-field-border px-3 text-xs text-muted transition-colors hover:text-foreground"
                  >
                    {protocolName(id)}
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {showForm ? (
            <div className="grid grid-cols-2 gap-2 text-sm">
              <label className="col-span-2 flex flex-col gap-1">
                <span>{t('progress.assessments.protocol')}</span>
                <Select
                  value={protocolId}
                  onChange={(event) => setProtocolId(event.target.value)}
                >
                  {protocolList.map((item) => (
                    <option key={item.id} value={item.id}>
                      {localize(item.name, locale)}
                    </option>
                  ))}
                </Select>
              </label>

              {protocol?.sides === 'both' ? (
                <label className="flex flex-col gap-1">
                  <span>{t('progress.assessments.side')}</span>
                  <Select
                    value={side}
                    onChange={(event) =>
                      setSide(event.target.value as 'left' | 'right')
                    }
                  >
                    <option value="left">
                      {t('progress.assessments.left')}
                    </option>
                    <option value="right">
                      {t('progress.assessments.right')}
                    </option>
                  </Select>
                </label>
              ) : null}

              <label className="flex flex-col gap-1">
                <span>
                  {t('progress.assessments.value')}
                  {protocol ? ` (${protocol.unit})` : ''}
                </span>
                <NumberInput value={value} onChange={setValue} />
              </label>

              <label className="flex flex-col gap-1">
                <span>{t('progress.assessments.pain')}</span>
                <NumberInput min={0} max={10} value={pain} onChange={setPain} />
              </label>

              <div className="col-span-2">
                <Button variant="primary" onPress={() => void save()}>
                  {t('progress.assessments.save')}
                </Button>
              </div>
            </div>
          ) : null}

          {trends.length > 0 ? (
            <ul className="flex flex-col gap-1 text-sm">
              {trends.map((trend) => (
                <li key={trend.key} className="flex flex-col gap-0.5">
                  <span className="flex justify-between gap-3">
                    <span>
                      {protocolName(trend.protocolId)}
                      {trend.side
                        ? ` (${t(`progress.assessments.${trend.side}`)})`
                        : ''}
                    </span>
                    <span className="text-muted">
                      {trend.points.map((point) => point.value).join(' → ')}{' '}
                      {trend.points[0]?.unit}
                    </span>
                  </span>
                  {regionsOf(trend.protocolId).length > 0 ? (
                    <span className="text-xs text-muted">
                      {regionsOf(trend.protocolId)
                        .map((region) => t(`enums.regions.${region}`))
                        .join(' · ')}
                    </span>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : (
            <div className="flex flex-col gap-2">
              <p className="text-sm text-muted">
                {t('progress.assessments.empty')}
              </p>
              <p className="text-xs text-muted">
                {t('progress.assessments.baseline')}
              </p>
              <Button
                size="sm"
                variant="secondary"
                className="self-start"
                onPress={() => {
                  if (suggestedIds[0]) setProtocolId(suggestedIds[0])
                  setShowForm(true)
                }}
              >
                {t('progress.assessments.baselineCta')}
              </Button>
            </div>
          )}

          {sorted.length > 0 ? (
            <ul className="flex flex-col gap-1 border-t border-border pt-2 text-xs text-muted">
              {sorted.map((result) => (
                <li
                  key={result.id}
                  className="flex items-center justify-between gap-2"
                >
                  <span>
                    {protocolName(result.protocolId)} · {result.value}{' '}
                    {result.unit} ·{' '}
                    {new Date(result.performedAt).toLocaleDateString()}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPendingDeleteId(result.id)}
                    className="rounded border border-field-border px-2 py-0.5"
                  >
                    {t('progress.assessments.delete')}
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </Card.Content>

      <ConfirmActionDialog
        isOpen={pendingDeleteId !== null}
        onOpenChange={(open) => {
          if (!open) setPendingDeleteId(null)
        }}
        title={t('progress.assessments.deleteTitle')}
        message={t('progress.assessments.deleteWarning')}
        confirmLabel={t('progress.assessments.delete')}
        onConfirm={async () => {
          if (pendingDeleteId) await remove(pendingDeleteId)
        }}
      />
    </Card>
  )
}
