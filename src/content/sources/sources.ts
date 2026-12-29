import type { LocalizedText } from '../../domain/shared/localized'

/**
 * Registro de fuentes bibliográficas. Cada evidencia con `sourceId` debe
 * apuntar aquí; `content:validate` comprueba que exista. Las citas se copian
 * de la ficha bibliográfica y no se inventan autores, años, DOI ni PMID.
 */
export type Source = {
  id: string
  label: LocalizedText
  url?: string
  doi?: string
  pmid?: string
  year?: number
  kind?:
    | 'systematic-review'
    | 'meta-analysis'
    | 'randomised-trial'
    | 'narrative-review'
    | 'expert-consensus'
  notes?: string
}

const source = (
  id: string,
  label: string,
  pmid: string,
  doi?: string,
  kind: Source['kind'] = 'systematic-review',
): Source => ({
  id,
  label: { es: label, ca: label, en: label },
  url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`,
  doi,
  pmid,
  kind,
})

export const sources: Source[] = [
  source(
    'S1',
    'Behm DG et al. Acute effects of muscle stretching on physical performance, range of motion, and injury incidence in healthy active individuals: a systematic review. Appl Physiol Nutr Metab. 2016.',
    '26642915',
    '10.1139/apnm-2015-0235',
  ),
  source(
    'S2',
    'Konrad A et al. Chronic effects of stretching on range of motion with consideration of potential moderating variables: a systematic review with meta-analysis. J Sport Health Sci. 2024.',
    '37301370',
    '10.1016/j.jshs.2023.06.002',
    'meta-analysis',
  ),
  source(
    'S3',
    'Takeuchi K et al. Long-term static stretching can decrease muscle stiffness: a systematic review and meta-analysis. Scand J Med Sci Sports. 2023.',
    '37231582',
    '10.1111/sms.14402',
    'meta-analysis',
  ),
  source(
    'S4',
    'Konrad A et al. Foam Rolling Training Effects on Range of Motion: A Systematic Review and Meta-Analysis. Sports Med. 2022.',
    '35616852',
    '10.1007/s40279-022-01699-8',
    'meta-analysis',
  ),
  source(
    'S5',
    'van Dyk N et al. Including the Nordic hamstring exercise in injury prevention programmes halves the rate of hamstring injuries: a systematic review and meta-analysis of 8459 athletes. Br J Sports Med. 2019.',
    '30808663',
    '10.1136/bjsports-2018-100045',
    'meta-analysis',
  ),
  source(
    'S6',
    'Al Attar WSA et al. Effect of Injury Prevention Programs that Include the Nordic Hamstring Exercise on Hamstring Injury Rates in Soccer Players: A Systematic Review and Meta-Analysis. Sports Med. 2017.',
    '27752982',
    '10.1007/s40279-016-0638-2',
    'meta-analysis',
  ),
  source(
    'S7',
    'Harøy J et al. The Adductor Strengthening Programme prevents groin problems among male football players: a cluster-randomised controlled trial. Br J Sports Med. 2019.',
    '29891614',
    '10.1136/bjsports-2017-098937',
    'randomised-trial',
  ),
  source(
    'S8',
    'Medeiros DM, Martini TF. Chronic effect of different types of stretching on ankle dorsiflexion range of motion: Systematic review and meta-analysis. Foot (Edinb). 2018.',
    '29223884',
    '10.1016/j.foot.2017.09.006',
    'meta-analysis',
  ),
  source(
    'S9',
    'Afonso J et al. Strength Training versus Stretching for Improving Range of Motion: A Systematic Review and Meta-Analysis. Healthcare (Basel). 2021.',
    '33917036',
    '10.3390/healthcare9040427',
    'meta-analysis',
  ),
  source(
    'S10',
    'Diong J et al. Eccentric exercise improves joint flexibility in adults: A systematic review update and meta-analysis. Musculoskelet Sci Pract. 2022.',
    '35390669',
    '10.1016/j.msksp.2022.102556',
    'meta-analysis',
  ),
  source(
    'S11',
    'Al Attar WSA et al. Injury prevention programs that include balance training exercises reduce ankle injury rates among soccer players: a systematic review. J Physiother. 2022.',
    '35753965',
    '10.1016/j.jphys.2022.05.019',
  ),
  source(
    'S12',
    'Heneghan NR et al. Clinical reasoning framework for thoracic spine exercise prescription in sport: a systematic review and narrative synthesis. BMJ Open Sport Exerc Med. 2020.',
    '32341799',
    '10.1136/bmjsem-2019-000713',
    'narrative-review',
  ),
  source(
    'S13',
    'Robles-Pérez R et al. Thoracic Manual Therapy With or Without Exercise Improves Pain and Disability in Subacromial Pain Syndrome: A Systematic Review of Randomized Trials. Healthcare (Basel). 2025.',
    '41095565',
    '10.3390/healthcare13192479',
  ),
  source(
    'S14',
    'Alshehri AF et al. Clinical Value of Scapular-Targeted Rehabilitation Within the Rotator Cuff Care Continuum: A Systematic Review and Meta-analysis. 2026.',
    '42544250',
    '10.52965/001c.165083',
    'meta-analysis',
  ),
  source(
    'S15',
    'Tena-Portilla A et al. Effectiveness of exercise in rotator cuff-related shoulder pain: a systematic review with meta-analysis. Physiother Theory Pract. 2026.',
    '42609059',
    '10.1080/09593985.2026.2717392',
    'meta-analysis',
  ),
  source(
    'S16',
    'Villanueva-Ruiz I et al. Effectiveness of Specific Neck Exercise for Nonspecific Neck Pain; Usefulness of Strategies for Patient Selection and Tailored Exercise-A Systematic Review With Meta-Analysis. Phys Ther. 2022.',
    '34935963',
    '10.1093/ptj/pzab259',
    'meta-analysis',
  ),
  source(
    'S17',
    'Laborde S et al. Effects of voluntary slow breathing on heart rate and heart rate variability: A systematic review and a meta-analysis. Neurosci Biobehav Rev. 2022.',
    '35623448',
    '10.1016/j.neubiorev.2022.104711',
    'meta-analysis',
  ),
  source(
    'S18',
    'Lauersen JB et al. The effectiveness of exercise interventions to prevent sports injuries: a systematic review and meta-analysis of randomised controlled trials. Br J Sports Med. 2014.',
    '24100287',
    '10.1136/bjsports-2013-092538',
    'meta-analysis',
  ),
  source(
    'S19',
    'Ghayomzadeh M et al. Effects of isometric vs. dynamic resistance training on isometric and isokinetic muscular strength: A systematic review with meta-analysis. J Sci Med Sport. 2025.',
    '40817007',
    '10.1016/j.jsams.2025.07.011',
    'meta-analysis',
  ),
  source(
    'S20',
    'Ingram LA et al. Optimising the Dose of Static Stretching to Improve Flexibility: A Systematic Review, Meta-analysis and Multivariate Meta-regression. Sports Med. 2025.',
    '39614059',
    '10.1007/s40279-024-02143-9',
    'meta-analysis',
  ),
  source(
    'S21',
    'Warneke K et al. Practical recommendations on stretching exercise: A Delphi consensus statement of international research experts. J Sport Health Sci. 2025.',
    '40513717',
    '10.1016/j.jshs.2025.101067',
    'expert-consensus',
  ),
]
