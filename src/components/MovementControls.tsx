// Oyuncunun yön tuşları
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Keyboard } from 'lucide-react'
import type { Direction } from '../types/game'
import { t, useLanguage } from '../state/language'

export const directionIcon = { up: ArrowUp, down: ArrowDown, left: ArrowLeft, right: ArrowRight }
const directionKeys = { up: 'W', down: 'S', left: 'A', right: 'D' }

export function MovementControls({ move, disabled, scanRequired = false }: { move: (direction: Direction) => void; disabled: boolean; scanRequired?: boolean }) {
  useLanguage()
  const key = (direction: Direction) => {
    const Icon = directionIcon[direction]
    return <button className="direction-button" onClick={() => move(direction)} disabled={disabled} aria-label={t(direction)}>
      <Icon size={20} /><kbd aria-hidden="true">{directionKeys[direction]}</kbd>
    </button>
  }
  return (
    <section className="panel controls-panel">
      <div className="panel-heading"><h2><Keyboard size={18} /> {t('movement')}</h2></div>
      <div className="dpad"><div />{key('up')}<div />{key('left')}{key('down')}{key('right')}</div>
      <p className={'panel-copy' + (scanRequired ? ' movement-lock' : '')}>{scanRequired ? t('scanRequired') : t('useKeys')}</p>
    </section>
  )
}
