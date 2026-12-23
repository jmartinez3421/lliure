import { Button, Card } from '@heroui/react'
import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useRepositoriesOrNull } from '@/app/providers/persistence'
import { ConfirmActionDialog } from '@/components/ui/ConfirmActionDialog'
import { SectionTitle } from '@/components/ui/SectionTitle'
import { Select } from '@/components/ui/Select'
import { TextField } from '@/components/ui/TextField'
import {
  isRestrictionActive,
  restrictionStrategy,
} from '@/domain/profile/restrictions'
import type { Restriction, RestrictionStrategy } from '@/domain/profile/types'
import { BODY_REGIONS, type BodyRegion } from '@/domain/shared/taxonomy'
import { newId } from '@/lib/id'
import { nowEpochMs } from '@/lib/time'

type ExpiryChoice = 'today' | 'threeDays' | 'oneWeek' | 'custom' | 'never'

const EXPIRY_CHOICES: ExpiryChoice[] = [
  'today',
  'threeDays',
  'oneWeek',
  'custom',
  'never',
]

function endOfDay(date: Date): string {
  const copy = new Date(date)
  copy.setHours(23, 59, 59, 999)
  return copy.toISOString()
}

function expiryToUntil(
  choice: ExpiryChoice,
  customDate: string,
  now: Date,
): string | undefined {
  if (choice === 'never') return undefined
  if (choice === 'today') return endOfDay(now)
  if (choice === 'threeDays' || choice === 'oneWeek') {
    const date = new Date(now)
    date.setDate(date.getDate() + (choice === 'threeDays' ? 3 : 7))
    return endOfDay(date)
  }
  if (!customDate) return undefined
  const date = new Date(`${customDate}T23:59:59.999`)
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString()
}

/**
 * Gestión de restricciones temporales por zona: crear, editar, caducar y
 * borrar. Son ajustes no clínicos que el motor usa como filtro/atención.
 */
export function RestrictionsSection() {
  const { t } = useTranslation()
  const repositories = useRepositoriesOrNull()
  const [restrictions, setRestrictions] = useState<Restriction[]>([])
  const [loaded, setLoaded] = useState(repositories === undefined)
  const [nowMs, setNowMs] = useState(0)
  const [formOpen, setFormOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [region, setRegion] = useState<BodyRegion>('shoulder-scapula')
  const [reason, setReason] = useState('')
  const [strategy, setStrategy] = useState<RestrictionStrategy>('avoid')
  const [expiry, setExpiry] = useState<ExpiryChoice>('oneWeek')
  const [customDate, setCustomDate] = useState('')
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null)

  const load = useCallback(() => {
    if (!repositories) return
    repositories.restrictions
      .list()
      .then((list) => {
        setRestrictions(list)
        setNowMs(nowEpochMs())
        setLoaded(true)
      })
      .catch(() => setLoaded(true))
  }, [repositories])

  useEffect(() => {
    load()
  }, [load])

  function resetForm() {
    setEditingId(null)
    setRegion('shoulder-scapula')
    setReason('')
    setStrategy('avoid')
    setExpiry('oneWeek')
    setCustomDate('')
  }

  function startEdit(restriction: Restriction) {
    setEditingId(restriction.id)
    setRegion(restriction.region)
    setReason(restriction.reason)
    setStrategy(restrictionStrategy(restriction))
    setExpiry('custom')
    setCustomDate(restriction.until ? restriction.until.slice(0, 10) : '')
    setFormOpen(true)
  }

  async function save() {
    const now = new Date()
    const restriction: Restriction = {
      id: editingId ?? newId(),
      region,
      reason: reason.trim(),
      strategy,
      until: expiryToUntil(expiry, customDate, now),
    }
    await repositories?.restrictions.save(restriction).catch(() => undefined)
    resetForm()
    setFormOpen(false)
    load()
  }

  async function remove(id: string) {
    await repositories?.restrictions.remove(id).catch(() => undefined)
    load()
  }

  if (!loaded) return null
  const now = new Date(nowMs)

  return (
    <Card>
      <Card.Header>
        <SectionTitle>{t('restrictions.title')}</SectionTitle>
      </Card.Header>
      <Card.Content>
        <div className="flex flex-col gap-3 text-sm">
          <p className="text-xs text-muted">{t('restrictions.help')}</p>

          {restrictions.length === 0 && !formOpen ? (
            <p className="text-muted">{t('restrictions.empty')}</p>
          ) : null}

          {restrictions.length > 0 ? (
            <ul className="flex flex-col gap-2">
              {restrictions.map((restriction) => {
                const active = isRestrictionActive(restriction, now)
                return (
                  <li
                    key={restriction.id}
                    className="flex items-start justify-between gap-2 border-b border-border pb-2 last:border-b-0"
                  >
                    <div className="min-w-0">
                      <p className="font-medium">
                        {t(`enums.regions.${restriction.region}`)}
                      </p>
                      <p className="text-xs text-muted">
                        {t(
                          `restrictions.strategies.${restrictionStrategy(restriction)}`,
                        )}
                        {restriction.reason ? ` · ${restriction.reason}` : ''}
                      </p>
                      <p className="text-xs text-muted">
                        {active
                          ? t('restrictions.active')
                          : t('restrictions.expired')}
                        {restriction.until
                          ? ` · ${t('restrictions.until', {
                              date: new Date(
                                restriction.until,
                              ).toLocaleDateString(),
                            })}`
                          : ''}
                      </p>
                    </div>
                    <div className="flex shrink-0 gap-1">
                      <button
                        type="button"
                        onClick={() => startEdit(restriction)}
                        className="rounded border border-field-border px-2 py-0.5 text-xs"
                      >
                        {t('restrictions.edit')}
                      </button>
                      <button
                        type="button"
                        onClick={() => setPendingDeleteId(restriction.id)}
                        className="rounded border border-field-border px-2 py-0.5 text-xs text-danger"
                      >
                        {t('restrictions.delete')}
                      </button>
                    </div>
                  </li>
                )
              })}
            </ul>
          ) : null}

          {formOpen ? (
            <div className="flex flex-col gap-3 rounded-3xl border-2 border-border p-4">
              <label
                className="flex flex-col gap-1"
                htmlFor="restriction-region"
              >
                <span>{t('restrictions.region')}</span>
                <Select
                  id="restriction-region"
                  value={region}
                  onChange={(event) =>
                    setRegion(event.target.value as BodyRegion)
                  }
                >
                  {BODY_REGIONS.map((item) => (
                    <option key={item} value={item}>
                      {t(`enums.regions.${item}`)}
                    </option>
                  ))}
                </Select>
              </label>

              <label
                className="flex flex-col gap-1"
                htmlFor="restriction-reason"
              >
                <span>{t('restrictions.reason')}</span>
                <TextField
                  id="restriction-reason"
                  type="text"
                  value={reason}
                  maxLength={80}
                  placeholder={t('restrictions.reasonPlaceholder')}
                  onChange={(event) => setReason(event.target.value)}
                />
              </label>

              <label
                className="flex flex-col gap-1"
                htmlFor="restriction-strategy"
              >
                <span>{t('restrictions.strategy')}</span>
                <Select
                  id="restriction-strategy"
                  value={strategy}
                  onChange={(event) =>
                    setStrategy(event.target.value as RestrictionStrategy)
                  }
                >
                  <option value="avoid">
                    {t('restrictions.strategies.avoid')}
                  </option>
                  <option value="reduce">
                    {t('restrictions.strategies.reduce')}
                  </option>
                </Select>
              </label>

              <label
                className="flex flex-col gap-1"
                htmlFor="restriction-expiry"
              >
                <span>{t('restrictions.expiry')}</span>
                <Select
                  id="restriction-expiry"
                  value={expiry}
                  onChange={(event) =>
                    setExpiry(event.target.value as ExpiryChoice)
                  }
                >
                  {EXPIRY_CHOICES.map((choice) => (
                    <option key={choice} value={choice}>
                      {t(`restrictions.expiries.${choice}`)}
                    </option>
                  ))}
                </Select>
              </label>

              {expiry === 'custom' ? (
                <label
                  className="flex flex-col gap-1"
                  htmlFor="restriction-until"
                >
                  <span>{t('restrictions.expiry')}</span>
                  <TextField
                    id="restriction-until"
                    type="date"
                    value={customDate}
                    onChange={(event) => setCustomDate(event.target.value)}
                    fullWidth={false}
                  />
                </label>
              ) : null}

              <div className="flex gap-2">
                <Button variant="primary" size="sm" onPress={() => void save()}>
                  {t('restrictions.save')}
                </Button>
                <Button
                  variant="tertiary"
                  size="sm"
                  onPress={() => {
                    resetForm()
                    setFormOpen(false)
                  }}
                >
                  {t('restrictions.cancel')}
                </Button>
              </div>
            </div>
          ) : (
            <Button
              variant="secondary"
              size="sm"
              onPress={() => {
                resetForm()
                setFormOpen(true)
              }}
            >
              {t('restrictions.add')}
            </Button>
          )}
        </div>
      </Card.Content>

      <ConfirmActionDialog
        isOpen={pendingDeleteId !== null}
        onOpenChange={(open) => {
          if (!open) setPendingDeleteId(null)
        }}
        title={t('restrictions.deleteTitle')}
        message={t('restrictions.deleteWarning')}
        confirmLabel={t('restrictions.delete')}
        onConfirm={async () => {
          if (pendingDeleteId) await remove(pendingDeleteId)
        }}
      />
    </Card>
  )
}
