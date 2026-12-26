import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Keyboard } from 'lucide-react'
import type { Direction } from '../types/game'

export const directionIcon = { up: ArrowUp, down: ArrowDown, left: ArrowLeft, right: ArrowRight }
const directionKeys = { up: 'W', down: 'S', left: 'A', right: 'D' }

export function MovementControls({ move, disabled }: { move: (direction: Direction) => void; disabled: boolean }) {
  const key = (direction: Direction) => {
    const Icon = directionIcon[direction]
    return <button className="direction-button" onClick={() => move(direction)} disabled={disabled} aria-label={'Move ' + direction}>
      <Icon size={20} /><kbd aria-hidden="true">{directionKeys[direction]}</kbd>
    </button>
  }
  return (
    <section className="panel controls-panel">
      <div className="panel-heading"><h2><Keyboard size={18} /> Movement</h2></div>
      <div className="dpad"><div />{key('up')}<div />{key('left')}{key('down')}{key('right')}</div>
      <p className="panel-copy">Use arrow keys or WASD.</p>
    </section>
  )
}
