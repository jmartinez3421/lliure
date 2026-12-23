import { Button, Card } from '@heroui/react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { APP_VERSION } from '@/app/version'
import { useExerciseCatalog } from '@/app/providers/exerciseCatalog'
import { useRepositoriesOrNull } from '@/app/providers/persistence'
import { ConfirmActionDialog } from '@/components/ui/ConfirmActionDialog'
import { SectionTitle } from '@/components/ui/SectionTitle'
import { Select } from '@/components/ui/Select'
import { contentManifest } from '@/content'
import type {
  ExportBundle,
  ImportMode,
} from '@/application/ports/export-import'
import {
  summarizeBundle,
  validateImportBundle,
} from '@/application/services/export-import'
import {
  buildDiagnosticReport,
  summarizeAnalytics,
  type StoredAnalyticsEvent,
} from '@/domain/analytics/events'
import type { AssessmentResult } from '@/domain/assessment/types'
import { sessionMinutes } from '@/domain/progress/metrics'
import type { SessionLog } from '@/domain/session/types'
import { SCHEMA_VERSION } from '@/infrastructure/persistence/dexie/db'

type Category =
  | 'sessions'
  | 'checkIns'
  | 'assessments'
  | 'breathing'
  | 'gamification'
  | 'favorites'
  | 'customExercises'

/** Qué borrado hay pendiente de confirmar en el diálogo común. */
type DeleteTarget = Category | 'reset' | 'analytics'

const CATEGORIES: Category[] = [
  'sessions',
  'checkIns',
  'assessments',
  'breathing',
  'gamification',
  'favorites',
  'customExercises',
]

function download(name: string, content: string, type: string): void {
  const blob = new Blob([content], { type })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = name
  anchor.click()
  URL.revokeObjectURL(url)
}

function sessionsCsv(sessions: SessionLog[]): string {
  const header = 'id,startedAt,completedAt,minutes,items'
  const rows = sessions.map((session) =>
    [
      session.id,
      session.startedAt,
      session.completedAt ?? '',
      sessionMinutes(session),
      session.completedItems.length,
    ].join(','),
  )
  return [header, ...rows].join('\n')
}

function assessmentsCsv(results: AssessmentResult[]): string {
  const header = 'id,protocolId,performedAt,side,value,unit,pain'
  const rows = results.map((result) =>
    [
      result.id,
      result.protocolId,
      result.performedAt,
      result.side ?? '',
      result.value,
      result.unit,
      result.pain,
    ].join(','),
  )
  return [header, ...rows].join('\n')
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

/** Gestión y portabilidad de datos: exportar, previsualizar, importar y borrar. */
export function DataPage() {
  const { t } = useTranslation()
  const repositories = useRepositoriesOrNull()
  const catalog = useExerciseCatalog()
  const [bundle, setBundle] = useState<ExportBundle | undefined>(undefined)
  const [fileName, setFileName] = useState('')
  const [errors, setErrors] = useState<string[]>([])
  const [mode, setMode] = useState<ImportMode>('replace')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [pendingDelete, setPendingDelete] = useState<DeleteTarget | null>(null)
  const [usage, setUsage] = useState<number | undefined>(undefined)
  const [analytics, setAnalytics] = useState<StoredAnalyticsEvent[]>([])

  useEffect(() => {
    void navigator.storage
      ?.estimate?.()
      .then((estimate) => setUsage(estimate.usage))
      .catch(() => undefined)
    void repositories?.analytics
      .list()
      .then(setAnalytics)
      .catch(() => undefined)
  }, [repositories])

  const summary = bundle ? summarizeBundle(bundle) : undefined
  const analyticsSummary = summarizeAnalytics(analytics)

  async function onFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return
    setFileName(file.name)
    setMessage('')
    try {
      const parsed: unknown = JSON.parse(await file.text())
      const found = validateImportBundle(parsed)
      setErrors(found)
      setBundle(found.length === 0 ? (parsed as ExportBundle) : undefined)
    } catch {
      setErrors(['import.error.notObject'])
      setBundle(undefined)
    }
  }

  async function exportJson() {
    if (!repositories) return
    const exported = await repositories.exportImport.exportBundle()
    download(
      `${exported.exportedAt.slice(0, 10)}-lliure.json`,
      JSON.stringify(exported, null, 2),
      'application/json',
    )
  }

  async function exportCsv() {
    if (!repositories) return
    const [sessions, assessments] = await Promise.all([
      repositories.sessions.list().catch(() => []),
      repositories.assessments.list().catch(() => []),
    ])
    download(
      'lliure-sesiones.csv',
      sessionsCsv(sessions),
      'text/csv;charset=utf-8',
    )
    download(
      'lliure-evaluaciones.csv',
      assessmentsCsv(assessments),
      'text/csv;charset=utf-8',
    )
  }

  async function runImport() {
    if (!repositories || !bundle) return
    setBusy(true)
    try {
      const result = await repositories.exportImport.importBundle(bundle, {
        mode,
        createBackup: true,
      })
      setMessage(t('data.imported', { count: result.imported }))
      // Recargar para reconciliar recordatorios y sesión activa con los datos.
      window.location.reload()
    } catch {
      setErrors(['import.error.failed'])
    } finally {
      setBusy(false)
    }
  }

  async function removeCategory(category: Category) {
    if (!repositories) return
    if (category === 'sessions') await repositories.sessions.clear()
    if (category === 'checkIns') await repositories.checkIns.clear()
    if (category === 'assessments') await repositories.assessments.clear()
    if (category === 'breathing') {
      await repositories.breathing.clearSessions()
      await repositories.wellness.clearSessions()
    }
    if (category === 'gamification') await repositories.gamification.clear()
    if (category === 'favorites') await repositories.favorites.clear()
    if (category === 'customExercises') {
      await repositories.exercises.clearCustom()
      await catalog.reload()
    }
    setMessage(t('data.deleted'))
  }

  async function reset() {
    if (!repositories) return
    await repositories.exportImport.clearAll()
    window.location.reload()
  }

  async function exportAnalytics() {
    if (!repositories) return
    const events = await repositories.analytics.list().catch(() => [])
    download(
      'lliure-analitica.json',
      JSON.stringify(events, null, 2),
      'application/json',
    )
  }

  async function exportDiagnostic() {
    if (!repositories) return
    const events = await repositories.analytics.list().catch(() => [])
    const report = buildDiagnosticReport({
      generatedAt: new Date().toISOString(),
      appVersion: APP_VERSION,
      schemaVersion: SCHEMA_VERSION,
      contentVersion: contentManifest.version,
      events,
    })
    download(
      'lliure-diagnostico.json',
      JSON.stringify(report, null, 2),
      'application/json',
    )
  }

  async function deleteAnalytics() {
    if (!repositories) return
    await repositories.analytics.clear().catch(() => undefined)
    setAnalytics([])
    setMessage(t('data.deleted'))
  }

  const deleteCopy =
    pendingDelete === 'reset'
      ? {
          title: t('data.deleteTitle'),
          message: t('data.deleteWarning'),
          confirmLabel: t('data.resetYes'),
        }
      : pendingDelete === 'analytics'
        ? {
            title: t('data.analyticsDeleteTitle'),
            message: t('data.analyticsDeleteWarning'),
            confirmLabel: t('data.deleteAnalytics'),
          }
        : pendingDelete
          ? {
              title: t('data.categoryDeleteTitle', {
                category: t(`data.categories.${pendingDelete}`),
              }),
              message: t('data.categoryDeleteWarning'),
              confirmLabel: t('actions.delete'),
            }
          : undefined

  async function confirmDelete() {
    if (pendingDelete === 'reset') await reset()
    if (pendingDelete === 'analytics') await deleteAnalytics()
    if (
      pendingDelete &&
      pendingDelete !== 'reset' &&
      pendingDelete !== 'analytics'
    ) {
      await removeCategory(pendingDelete)
    }
  }

  return (
    <section className="flex flex-col gap-5">
      <div>
        <h1 className="text-2xl font-semibold">{t('pages.data.title')}</h1>
        <p className="text-sm text-muted">{t('pages.data.subtitle')}</p>
      </div>

      <Card>
        <Card.Header>
          <SectionTitle>{t('data.export')}</SectionTitle>
        </Card.Header>
        <Card.Content className="flex flex-col gap-2 text-sm">
          <p className="text-xs text-muted">{t('data.exportHelp')}</p>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="primary"
              size="sm"
              onPress={() => void exportJson()}
            >
              {t('data.exportJson')}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onPress={() => void exportCsv()}
            >
              {t('data.exportCsv')}
            </Button>
          </div>
        </Card.Content>
      </Card>

      <Card>
        <Card.Header>
          <SectionTitle>{t('data.import')}</SectionTitle>
        </Card.Header>
        <Card.Content className="flex flex-col gap-3 text-sm">
          <p className="text-xs text-muted">{t('data.importHelp')}</p>
          <input
            type="file"
            accept="application/json,.json"
            aria-label={t('data.importFile')}
            onChange={(event) => void onFile(event)}
            className="min-h-12 text-sm file:mr-3 file:min-h-11 file:rounded-2xl file:border-0 file:bg-surface-tertiary file:px-4 file:font-display file:text-base file:text-foreground"
          />
          {fileName ? <p className="text-xs text-muted">{fileName}</p> : null}

          {errors.length > 0 ? (
            <ul className="list-disc pl-5 text-xs text-danger">
              {errors.map((error) => (
                <li key={error}>{t(error)}</li>
              ))}
            </ul>
          ) : null}

          {bundle && summary ? (
            <div className="flex flex-col gap-2">
              <p className="text-xs text-muted">
                {t('data.preview', { count: summary.total })}
              </p>
              <ul className="grid grid-cols-2 gap-1 text-xs text-muted">
                {Object.entries(summary.counts).map(([key, count]) => (
                  <li key={key}>
                    {t(`data.fields.${key}`)}: {count}
                  </li>
                ))}
              </ul>
              <label className="flex flex-col gap-1" htmlFor="import-mode">
                <span>{t('data.mode')}</span>
                <Select
                  id="import-mode"
                  value={mode}
                  onChange={(event) =>
                    setMode(event.target.value as ImportMode)
                  }
                >
                  <option value="replace">{t('data.modeReplace')}</option>
                  <option value="merge">{t('data.modeMerge')}</option>
                </Select>
              </label>
              <p className="text-xs text-muted">{t('data.modeHelp')}</p>
              <Button
                variant="primary"
                size="sm"
                isDisabled={busy}
                onPress={() => void runImport()}
              >
                {t('data.confirmImport')}
              </Button>
            </div>
          ) : null}
        </Card.Content>
      </Card>

      <Card>
        <Card.Header>
          <SectionTitle>{t('data.delete')}</SectionTitle>
        </Card.Header>
        <Card.Content className="flex flex-wrap gap-2 text-sm">
          {CATEGORIES.map((category) => (
            <Button
              key={category}
              variant="secondary"
              size="sm"
              onPress={() => setPendingDelete(category)}
            >
              {t(`data.categories.${category}`)}
            </Button>
          ))}
        </Card.Content>
      </Card>

      <Card>
        <Card.Header>
          <SectionTitle>{t('data.analytics')}</SectionTitle>
        </Card.Header>
        <Card.Content className="flex flex-col gap-2 text-sm">
          <p className="text-xs text-muted">{t('data.analyticsHelp')}</p>
          <p className="text-xs text-muted">
            {t('data.analyticsTotal', { count: analyticsSummary.total })}
          </p>
          <ul className="grid grid-cols-2 gap-1 text-xs text-muted">
            <li>
              {t('data.analyticsChosen')}: {analyticsSummary.chosenMinutes} min
            </li>
            <li>
              {t('data.analyticsCompleted')}:{' '}
              {analyticsSummary.completedMinutes} min
            </li>
            <li>
              {t('data.analyticsAbandoned')}:{' '}
              {analyticsSummary.abandonedMinutes} min
            </li>
            <li>
              {t('data.analyticsSubstitutions')}:{' '}
              {analyticsSummary.substitutions}
            </li>
            {analyticsSummary.usefulnessAvg !== undefined ? (
              <li>
                {t('data.analyticsUsefulness')}:{' '}
                {analyticsSummary.usefulnessAvg}
              </li>
            ) : null}
          </ul>
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="secondary"
              onPress={() => void exportAnalytics()}
            >
              {t('data.exportAnalytics')}
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onPress={() => void exportDiagnostic()}
            >
              {t('data.diagnostic')}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onPress={() => setPendingDelete('analytics')}
            >
              <span className="text-danger">{t('data.deleteAnalytics')}</span>
            </Button>
          </div>
        </Card.Content>
      </Card>

      <Card>
        <Card.Header>
          <SectionTitle>{t('data.storage')}</SectionTitle>
        </Card.Header>
        <Card.Content className="flex flex-col gap-2 text-sm">
          <p className="text-xs text-muted">
            {t('data.contentVersion')}: {contentManifest.version}
          </p>
          <p className="text-xs text-muted">
            {t('data.usage')}:{' '}
            {usage !== undefined ? formatBytes(usage) : t('data.usageUnknown')}
          </p>
          <Button
            variant="ghost"
            size="sm"
            onPress={() => setPendingDelete('reset')}
          >
            <span className="text-danger">{t('data.reset')}</span>
          </Button>
        </Card.Content>
      </Card>

      {message ? <p className="text-xs text-muted">{message}</p> : null}

      <ConfirmActionDialog
        isOpen={pendingDelete !== null}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null)
        }}
        title={deleteCopy?.title ?? ''}
        message={deleteCopy?.message ?? ''}
        confirmLabel={deleteCopy?.confirmLabel}
        onConfirm={confirmDelete}
      />
    </section>
  )
}
