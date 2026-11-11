import type { TFunction } from 'i18next'
import type { Prescription } from '@/domain/exercise/types'

/** Formatea una prescripción reutilizando las unidades de i18n. */
export function formatPrescription(
  prescription: Prescription,
  t: TFunction,
): string {
  const base = `${prescription.sets} × ${prescription.value} ${t(`units.${prescription.unit}`)}`
  const side = prescription.perSide
    ? `${base} (${t('recommendation.perSide')})`
    : base
  const tempo = prescription.tempo
    ? ` · ${t('prescription.tempo')}: ${prescription.tempo}`
    : ''
  const rpe = prescription.targetRpe
    ? ` · ${t('prescription.rpe', {
        min: prescription.targetRpe[0],
        max: prescription.targetRpe[1],
      })}`
    : ''
  return `${side}${tempo}${rpe}`
}
