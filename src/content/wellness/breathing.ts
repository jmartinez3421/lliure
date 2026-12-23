import type { BreathStep, WellnessPhase } from '../../domain/wellness/types'
import type { BreathingProtocol } from './types'

const cycle = (
  ...steps: readonly (readonly [WellnessPhase, number])[]
): BreathStep[] => steps.map(([phase, seconds]) => ({ phase, seconds }))

const box = (seconds: number) =>
  cycle(
    ['inhale', seconds],
    ['hold-in', seconds],
    ['exhale', seconds],
    ['hold-out', seconds],
  )

export const breathingProtocols: readonly BreathingProtocol[] = [
  {
    kind: 'breathing',
    slug: 'physiological-sigh',
    name: {
      es: 'Suspiro Fisiológico',
      ca: 'Sospir Fisiològic',
      en: 'Physiological Sigh',
    },
    summary: {
      es: 'Doble inhalación y soltar largo.',
      ca: 'Doble inhalació i deixar anar llarg.',
      en: 'Double inhale, long release.',
    },
    about: {
      es: 'Inhala por la nariz, añade un sorbo corto arriba del todo y suelta el aire despacio por la boca. Para cuando el día se te ha acelerado y solo tienes un minuto.',
      ca: 'Inhala pel nas, afegeix un glop curt a dalt de tot i deixa anar l’aire a poc a poc per la boca. Per quan el dia se t’ha accelerat i només tens un minut.',
      en: 'Breathe in through your nose, add a short sip at the very top and let the air out slowly through your mouth. For when the day has sped up and you only have a minute.',
    },
    minutes: [1, 2, 5],
    paces: [
      {
        id: 'normal',
        cycle: cycle(['inhale', 2.5], ['inhale-top', 1], ['exhale', 6]),
      },
    ],
  },
  {
    kind: 'breathing',
    slug: 'coherence',
    name: { es: 'Coherencia', ca: 'Coherència', en: 'Coherence' },
    summary: {
      es: 'Un vaivén regular, sin parar el aire.',
      ca: 'Un vaivé regular, sense aturar l’aire.',
      en: 'A steady sway, no holding.',
    },
    about: {
      es: 'Cinco segundos y medio dentro, cinco y medio fuera. Sin retenciones y sin llenarte a tope: solo ritmo. Va bien antes de estirar o al cerrar el portátil.',
      ca: 'Cinc segons i mig dins, cinc i mig fora. Sense retencions i sense omplir-te del tot: només ritme. Va bé abans d’estirar o en tancar el portàtil.',
      en: 'Five and a half seconds in, five and a half out. No holds and no filling up to the brim: just rhythm. Good before stretching or after closing the laptop.',
    },
    minutes: [3, 5, 10, 15],
    paces: [
      { id: 'normal', cycle: cycle(['inhale', 5.5], ['exhale', 5.5]) },
      { id: 'soft', cycle: cycle(['inhale', 4.5], ['exhale', 4.5]) },
    ],
  },
  {
    kind: 'breathing',
    slug: 'box',
    name: {
      es: 'Respiración Cuadrada',
      ca: 'Respiració Quadrada',
      en: 'Box Breathing',
    },
    summary: {
      es: 'Cuatro lados iguales para centrarte.',
      ca: 'Quatre costats iguals per centrar-te.',
      en: 'Four even sides to focus.',
    },
    about: {
      es: 'Inhala, mantén, exhala y mantén, siempre el mismo tiempo. Contar los lados ocupa la cabeza, y de eso se trata. Para antes de entrenar, competir o ponerte a trabajar.',
      ca: 'Inhala, mantén, exhala i mantén, sempre el mateix temps. Comptar els costats ocupa el cap, i d’això es tracta. Per abans d’entrenar, competir o posar-te a treballar.',
      en: 'In, hold, out, hold, always for the same time. Counting the sides keeps your head busy, and that is the point. For before training, competing or getting to work.',
    },
    minutes: [2, 5, 10],
    paces: [
      { id: 'normal', cycle: box(4) },
      { id: 'soft', cycle: box(3) },
      { id: 'advanced', cycle: box(5) },
    ],
  },
  {
    kind: 'breathing',
    slug: 'downshift',
    name: {
      es: 'Vuelta a la Guarida',
      ca: 'Tornada al Cau',
      en: 'Back to the Den',
    },
    summary: {
      es: 'Exhala el doble de lo que inhalas.',
      ca: 'Exhala el doble del que inhales.',
      en: 'Exhale twice as long as you inhale.',
    },
    about: {
      es: 'Cuatro segundos por la nariz y ocho para soltar. Para bajar revoluciones cuando acabas de entrenar. Si ocho se te hacen largos, elige el ritmo suave.',
      ca: 'Quatre segons pel nas i vuit per deixar anar. Per abaixar revolucions quan acabes d’entrenar. Si vuit se’t fan llargs, tria el ritme suau.',
      en: 'Four seconds through the nose and eight to let go. For winding down right after training. If eight feels long, choose the gentle pace.',
    },
    minutes: [3, 5, 10],
    paces: [
      { id: 'normal', cycle: cycle(['inhale', 4], ['exhale', 8]) },
      { id: 'soft', cycle: cycle(['inhale', 3], ['exhale', 6]) },
    ],
  },
  {
    kind: 'breathing',
    slug: 'four-seven-eight',
    name: {
      es: 'Apagar Motores 4-7-8',
      ca: 'Apagar Motors 4-7-8',
      en: 'Engines Off 4-7-8',
    },
    summary: {
      es: 'Un ritmo lento para el final del día.',
      ca: 'Un ritme lent per al final del dia.',
      en: 'A slow pace for the end of the day.',
    },
    about: {
      es: 'Inhala cuatro, mantén siete sin apretar y exhala ocho. Hazlo ya en la cama o casi. La retención es larga: si te agobia, usa el ritmo suave o cambia de respiración.',
      ca: 'Inhala quatre, mantén set sense prémer i exhala vuit. Fes-ho ja al llit o gairebé. La retenció és llarga: si t’angoixa, fes servir el ritme suau o canvia de respiració.',
      en: 'In for four, hold for seven without straining, out for eight. Do it in bed or nearly there. The hold is long: if it bothers you, use the gentle pace or pick another breath.',
    },
    minutes: [2, 4, 6],
    paces: [
      {
        id: 'normal',
        cycle: cycle(['inhale', 4], ['hold-in', 7], ['exhale', 8]),
      },
      {
        id: 'soft',
        cycle: cycle(['inhale', 3], ['hold-in', 4], ['exhale', 6]),
      },
    ],
  },
]
