import { Button, Card } from '@heroui/react'
import { useState } from 'react'
import { ConfirmActionDialog } from '@/components/ui/ConfirmActionDialog'
import { SectionTitle } from '@/components/ui/SectionTitle'
import { Select } from '@/components/ui/Select'
import { TextField } from '@/components/ui/TextField'
import { useTranslation } from 'react-i18next'
import type { Reminder, ReminderKind, Weekday } from '@/domain/profile/types'
import { useReminders } from '@/hooks/useReminders'
import { newId } from '@/lib/id'

const WEEKDAYS: Weekday[] = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']
const KINDS: ReminderKind[] = ['morning', 'night', 'assessment']

function toggle(list: Weekday[], value: Weekday, enabled: boolean): Weekday[] {
  if (enabled) return list.includes(value) ? list : [...list, value]
  return list.filter((item) => item !== value)
}

export function RemindersSection() {
  const { t } = useTranslation()
  const { reminders, permission, loaded, supported, save, remove, enable } =
    useReminders()
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null)

  function update(id: string, patch: Partial<Reminder>) {
    const current = reminders.find((item) => item.id === id)
    if (!current) return
    void save({ ...current, ...patch })
  }

  function add() {
    void save({
      id: newId(),
      label: { es: 'morning' },
      time: '07:30',
      days: ['mon', 'tue', 'wed', 'thu', 'fri'],
      enabled: true,
      kind: 'morning',
    })
  }

  return (
    <Card>
      <Card.Header>
        <SectionTitle>{t('reminders.title')}</SectionTitle>
      </Card.Header>
      <Card.Content>
        <div className="flex flex-col gap-3">
          <p className="text-sm text-muted">{t('reminders.permissionHelp')}</p>
          {!supported ? (
            <p className="text-xs text-warning">{t('reminders.unsupported')}</p>
          ) : null}
          <p className="text-xs text-muted">
            {t(`reminders.permission.${permission}`)}
          </p>
          <div>
            <Button size="sm" variant="secondary" onPress={() => void enable()}>
              {t('reminders.enable')}
            </Button>
          </div>

          {loaded ? (
            <ul className="flex flex-col gap-3">
              {reminders.map((reminder) => (
                <li
                  key={reminder.id}
                  className="flex flex-col gap-2 rounded border border-border p-3"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <Select
                      controlSize="sm"
                      fullWidth={false}
                      value={reminder.kind}
                      aria-label={t('reminders.kind')}
                      onChange={(event) =>
                        update(reminder.id, {
                          kind: event.target.value as ReminderKind,
                        })
                      }
                    >
                      {KINDS.map((kind) => (
                        <option key={kind} value={kind}>
                          {t(`reminders.kinds.${kind}`)}
                        </option>
                      ))}
                    </Select>
                    <TextField
                      type="time"
                      value={reminder.time}
                      aria-label={t('reminders.time')}
                      onChange={(event) =>
                        update(reminder.id, { time: event.target.value })
                      }
                      controlSize="sm"
                      fullWidth={false}
                      className="w-32"
                    />
                    <label className="flex items-center gap-1 text-xs">
                      <input
                        type="checkbox"
                        checked={reminder.enabled}
                        onChange={(event) =>
                          update(reminder.id, { enabled: event.target.checked })
                        }
                        style={{ accentColor: 'var(--accent)' }}
                      />
                      {t('reminders.enabled')}
                    </label>
                    <button
                      type="button"
                      onClick={() => setPendingDeleteId(reminder.id)}
                      className="rounded border border-field-border px-2 py-0.5 text-xs"
                    >
                      {t('reminders.delete')}
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {WEEKDAYS.map((day) => {
                      const selected = reminder.days.includes(day)
                      return (
                        <button
                          key={day}
                          type="button"
                          aria-pressed={selected}
                          onClick={() =>
                            update(reminder.id, {
                              days: toggle(reminder.days, day, !selected),
                            })
                          }
                          className={[
                            'rounded border px-2 py-0.5 text-xs',
                            selected
                              ? 'border-accent bg-accent-soft text-accent'
                              : 'border-field-border text-muted',
                          ].join(' ')}
                        >
                          {t(`enums.weekdays.${day}`)}
                        </button>
                      )
                    })}
                  </div>
                </li>
              ))}
            </ul>
          ) : null}

          <Button size="sm" variant="primary" onPress={add}>
            {t('reminders.add')}
          </Button>
        </div>
      </Card.Content>

      <ConfirmActionDialog
        isOpen={pendingDeleteId !== null}
        onOpenChange={(open) => {
          if (!open) setPendingDeleteId(null)
        }}
        title={t('reminders.deleteTitle')}
        message={t('reminders.deleteWarning')}
        confirmLabel={t('reminders.delete')}
        onConfirm={async () => {
          if (pendingDeleteId) await remove(pendingDeleteId)
        }}
      />
    </Card>
  )
}
