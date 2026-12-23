import { Button, Card } from '@heroui/react'
import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { TactileButton } from '@/components/gamification/TactileButton'
import { XPBar } from '@/components/gamification/XPBar'
import { WOLF_CLIPS } from '@/components/mascot/clips'
import { Floki } from '@/components/mascot3d/Floki'
import { openStage } from '@/components/mascot3d/open-stage'
import { TundraScene } from '@/components/mascot/TundraScene'
import { IconTile } from '@/components/ui/IconTile'
import {
  BandanaIcon,
  BuffIcon,
  CloudHaloIcon,
  CrystalIcon,
  GogglesIcon,
  HeadbandIcon,
  MatIcon,
  NinjaBandIcon,
  ShieldIcon,
  SnowGogglesIcon,
  SunIcon,
} from '@/components/ui/icons'
import type { Tone } from '@/components/ui/tones'
import { SectionTitle } from '@/components/ui/SectionTitle'
import {
  ARMORY,
  MAX_SHIELDS,
  type CosmeticSlot,
  type GamificationSummary,
} from '@/domain/gamification'
import { useFeedback } from '@/hooks/useFeedback'

const IDLE = WOLF_CLIPS.find((clip) => clip.id === 'floki-idle-rebel')!

const COSMETIC: Record<string, { tone: Tone; icon: ReactNode }> = {
  'frost-shield': { tone: 'aurora', icon: <ShieldIcon /> },
  'red-bandana': { tone: 'berry', icon: <BandanaIcon /> },
  'rebel-headband': { tone: 'ember', icon: <HeadbandIcon /> },
  'blizzard-goggles': { tone: 'glacier', icon: <GogglesIcon /> },
  'golden-mat': { tone: 'amber', icon: <MatIcon /> },
  'aurora-aura': { tone: 'mint', icon: <SunIcon /> },
  // Los accesorios en 3D tienen otro diseño que los del dibujo.
  ...(openStage && {
    'red-bandana': { tone: 'mint', icon: <BuffIcon /> },
    'rebel-headband': { tone: 'glacier', icon: <NinjaBandIcon /> },
    'blizzard-goggles': { tone: 'ember', icon: <SnowGogglesIcon /> },
    'aurora-aura': { tone: 'aurora', icon: <CloudHaloIcon /> },
  }),
}

type FlokiDenProps = {
  game: GamificationSummary
  onBuy: (itemId: string) => void
  onEquip: (slot: CosmeticSlot, itemId?: string) => void
}

/** Rango de Floki y armería, con prueba en vivo antes de gastar nada. */
export function FlokiDen({ game, onBuy, onEquip }: FlokiDenProps) {
  const { t } = useTranslation()
  const feedback = useFeedback()
  const [selectedId, setSelectedId] = useState<string | undefined>(undefined)
  const selected = ARMORY.find((item) => item.id === selectedId)
  const owned = selected ? game.owned.includes(selected.id) : false
  const worn =
    selected?.slot !== undefined && game.equipped[selected.slot] === selected.id
  const missing = selected ? selected.cost - game.crystals : 0
  const shieldsFull =
    selected && !selected.slot && game.streak.shields >= MAX_SHIELDS

  // Lo comprado se ve tal como está puesto; lo demás, de prueba.
  const outfit =
    selected?.slot && !owned
      ? { ...game.equipped, [selected.slot]: selected.id }
      : game.equipped

  return (
    <>
      <section className="block-tone relative overflow-hidden px-5 pb-5">
        <TundraScene />
        <div className="relative flex flex-col items-center gap-3">
          <Floki
            turnable
            onTone
            trying={selected?.slot !== undefined && !owned}
            clip={IDLE}
            outfit={outfit}
            className="w-full max-w-64"
          />
          <div className="flex w-full flex-col gap-3 rounded-3xl bg-tone-paper p-4 text-tone-deep [--surface-tertiary:color-mix(in_oklab,var(--tone)_30%,var(--tone-paper))]">
            <div className="text-center">
              <p className="text-sm font-medium">{t('gamification.rank')}</p>
              <h2 className="text-2xl leading-tight">
                {t(game.level.titleKey)}
              </h2>
            </div>
            <XPBar
              level={game.level.level}
              current={game.level.current}
              target={game.level.target}
              onPaper
            />
          </div>
        </div>
      </section>

      <Card>
        <Card.Header>
          <div className="flex items-center justify-between gap-2">
            <SectionTitle>{t('floki.armory.title')}</SectionTitle>
            <span className="flex items-center gap-1 font-display text-base text-frost-crystal">
              <CrystalIcon className="tone-glacier tone-icon size-5" />
              <span>{t('floki.armory.balance', { count: game.crystals })}</span>
            </span>
          </div>
          <Card.Description>{t('floki.armory.help')}</Card.Description>
        </Card.Header>
        <Card.Content className="flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-2.5">
            {ARMORY.map((item) => {
              const name = t(item.nameKey)
              const has = game.owned.includes(item.id)
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={selectedId === item.id}
                  aria-label={t('floki.armory.tryOn', { name })}
                  onClick={() =>
                    setSelectedId(selectedId === item.id ? undefined : item.id)
                  }
                  className="chip-key w-full flex-col items-start gap-2 py-3 text-left"
                >
                  <IconTile tone={COSMETIC[item.id]?.tone ?? 'glacier'}>
                    {COSMETIC[item.id]?.icon ?? <CrystalIcon />}
                  </IconTile>
                  <span className="min-w-0 flex-1">
                    <span className="block leading-tight font-semibold hyphens-auto">
                      {name}
                    </span>
                    <span className="mt-0.5 flex items-center gap-1 text-[13px] font-medium text-muted">
                      {has ? (
                        t('gamification.unlocked')
                      ) : (
                        <>
                          <CrystalIcon className="h-3.5 w-3.5 text-frost-crystal" />
                          {item.cost}
                        </>
                      )}
                    </span>
                  </span>
                </button>
              )
            })}
          </div>

          {selected ? (
            <div aria-live="polite" className="flex flex-col gap-2">
              {selected.slot ? null : (
                <p className="text-sm text-muted">
                  {t('floki.armory.shieldHelp', {
                    count: game.streak.shields,
                  })}
                </p>
              )}
              {owned && selected.slot ? (
                <Button
                  variant="secondary"
                  onPress={() => {
                    feedback({ sound: 'pop', haptic: true })
                    onEquip(selected.slot!, worn ? undefined : selected.id)
                  }}
                >
                  {worn ? t('floki.armory.remove') : t('floki.armory.equip')}
                </Button>
              ) : shieldsFull ? (
                <p className="text-sm font-medium">
                  {t('gamification.armory.error.shieldsFull')}
                </p>
              ) : missing > 0 ? (
                <p className="text-sm font-medium">
                  {t('floki.armory.missing', { count: missing })}
                </p>
              ) : (
                <TactileButton
                  sound="purchase"
                  onPress={() => onBuy(selected.id)}
                >
                  {t('floki.armory.buy', { count: selected.cost })}
                  <CrystalIcon className="h-4 w-4" />
                </TactileButton>
              )}
            </div>
          ) : null}
        </Card.Content>
      </Card>
    </>
  )
}
