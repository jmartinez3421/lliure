import type { TFunction } from 'i18next'
import type { Prescription } from '@/domain/exercise/types'

/** Formatea una prescripción reutilizando las unidades de i18n. */
export function formatPrescription(
  prescription: Prescription,
  t: TFunction,
): string {
  const base = `${prescription.sets} × ${prescription.value} ${t(`units.${prescription.unit}`)}`
  return prescription.perSide
    ? `${base} (${t('recommendation.perSide')})`
    : base
}
