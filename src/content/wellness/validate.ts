import {
  buildMeditationTimeline,
  minimumSeconds,
} from '../../domain/wellness/timeline'
import { BANNED_PHRASES, type ContentIssue } from '../validation'
import type { Text, WellnessProtocol } from './types'

const LOCALES = ['es', 'ca', 'en'] as const

/** Textos completos y prudentes, y duraciones en las que todo cabe. */
export function validateWellness(
  protocols: readonly WellnessProtocol[],
): ContentIssue[] {
  const issues: ContentIssue[] = []
  const slugs = new Set<string>()

  for (const protocol of protocols) {
    const add = (code: string, message: string) =>
      issues.push({
        level: 'error',
        code,
        message,
        ref: `wellness:${protocol.slug}`,
      })
    const check = (label: string, text: Text | undefined) => {
      for (const locale of LOCALES) {
        const value = text?.[locale]?.trim()
        if (!value) {
          add('wellness-text', `Falta «${label}» en ${locale}`)
          continue
        }
        const phrase = BANNED_PHRASES.find((banned) =>
          value.toLowerCase().includes(banned),
        )
        if (phrase) add('banned-phrase', `«${label}» usa «${phrase}»`)
      }
    }

    if (slugs.has(protocol.slug)) {
      add('duplicate-slug', `Slug repetido: ${protocol.slug}`)
    }
    slugs.add(protocol.slug)

    check('name', protocol.name)
    check('summary', protocol.summary)
    check('about', protocol.about)

    const { minutes } = protocol
    if (
      minutes.length === 0 ||
      minutes.some((value, index) => index > 0 && value <= minutes[index - 1]!)
    ) {
      add('wellness-duration', 'Las duraciones deben crecer')
    }

    if (protocol.kind !== 'meditation') continue
    const { spec, cues } = protocol
    const total = (parts: readonly { seconds: number }[]) =>
      parts.reduce((sum, part) => sum + part.seconds, 0)
    const intro = total(spec.intro)
    const outro = total(spec.outro)
    if (intro < 30 || intro > 50 || outro < 30 || outro > 40) {
      add(
        'wellness-timing',
        `Intro de 30–50 s y cierre de 30–40 s (hay ${intro} y ${outro})`,
      )
    }
    for (const value of minutes) {
      if (value * 60 < minimumSeconds(spec)) {
        add('wellness-duration', `No cabe en ${value} min`)
        continue
      }
      for (const { cue } of buildMeditationTimeline(spec, value * 60)
        .segments) {
        if (cue && !cues[cue]) check(cue, undefined)
      }
    }
    for (const [id, text] of Object.entries(cues)) check(id, text)
  }
  return issues
}
