import { Button, Card } from '@heroui/react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { TactileButton } from '@/components/gamification/TactileButton'
import { XPBar } from '@/components/gamification/XPBar'
import { WOLF_CLIPS } from '@/components/mascot/clips'
import { WolfAnimation } from '@/components/mascot/WolfAnimation'
import { CrystalIcon } from '@/components/ui/icons'
import { SectionTitle } from '@/components/ui/SectionTitle'
import {
  ARMORY,
  MAX_SHIELDS,
  type CosmeticSlot,
  type GamificationSummary,
} from '@/domain/gamification'
import { useFeedback } from '@/hooks/useFeedback'

const IDLE = WOLF_CLIPS.find((clip) => clip.id === 'floki-idle-rebel')!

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
      <Card>
        <Card.Content className="flex flex-col items-center gap-3">
          <WolfAnimation
            clip={IDLE}
            outfit={outfit}
            className="w-full max-w-64"
          />
          <div className="text-center">
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
              {t('gamification.rank')}
            </p>
            <SectionTitle>{t(game.level.titleKey)}</SectionTitle>
          </div>
          <div className="w-full">
            <XPBar
              level={game.level.level}
              current={game.level.current}
              target={game.level.target}
            />
          </div>
        </Card.Content>
      </Card>

      <Card>
        <Card.Header>
          <div className="flex items-center justify-between gap-2">
            <SectionTitle>{t('floki.armory.title')}</SectionTitle>
            <span className="flex items-center gap-1 text-sm font-medium text-frost-crystal">
              <CrystalIcon className="h-4 w-4" />
              <span>{t('floki.armory.balance', { count: game.crystals })}</span>
            </span>
          </div>
          <Card.Description>{t('floki.armory.help')}</Card.Description>
        </Card.Header>
        <Card.Content className="flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-2">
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
                  className={`flex min-h-16 flex-col justify-center rounded-2xl border px-3 text-left text-sm ${
                    selectedId === item.id
                      ? 'border-accent bg-accent-soft'
                      : 'border-border bg-surface-secondary'
                  }`}
                >
                  <span className="font-medium">{name}</span>
                  <span className="flex items-center gap-1 text-xs text-muted">
                    {has ? (
                      t('gamification.unlocked')
                    ) : (
                      <>
                        <CrystalIcon className="h-3.5 w-3.5 text-frost-crystal" />
                        {item.cost}
                      </>
                    )}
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
