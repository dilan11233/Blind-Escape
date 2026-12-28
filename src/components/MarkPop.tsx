import laugh from '../assets/knight/laugh.svg'
import sad from '../assets/knight/sad.svg'
import sly from '../assets/knight/sly.svg'
import surprised from '../assets/knight/surprised.svg'
import think from '../assets/knight/think.svg'
import wave from '../assets/knight/wave.svg'
import type { CellMark } from '../types/game'

const poses: Record<CellMark, readonly string[]> = {
  added: [think, wave],
  retained: [sly, laugh],
  eliminated: [sad, surprised],
}
const moves = ['jump', 'peek', 'spin', 'drop'] as const

// Kare işaretlenince şövalye kısa bir animasyonla görünür
export function MarkPop({ mark, count }: { mark: CellMark; count: number }) {
  return <span className={'mark-pop pop-' + moves[count % moves.length]} aria-hidden="true">
    <img src={poses[mark][Math.floor(count / 2) % 2]} alt="" draggable={false} />
  </span>
}
