import type { ReactNode } from 'react'
import { Crosshair, EyeOff } from 'lucide-react'
import run from '../assets/knight/run.svg'
import { DoorCelebration } from './Celebration'
import type { Party } from './Celebration'
import { Door } from './Door'
import { mazeStyle } from './mazeStyle'
import { isOpen } from '../engine/movement'
import type { GameView } from '../types/game'
import { cellLabel, say, t, useLanguage } from '../state/language'

const marks = { added: '+', retained: '•', eliminated: '×', empty: '' }

// Kâhin modunun haritası: labirentin üstünde inanç durumunu gösterir
export function AIBeliefGrid({ view, party = null, steps }: { view: GameView; party?: Party | null; steps?: ReactNode }) {
  useLanguage()
  const labels = {
    added: say('yeni olası konum', 'newly possible'),
    retained: say('hâlâ olası', 'still possible'),
    eliminated: say('az önce elendi', 'just eliminated'),
    empty: say('olası görülmüyor', 'not considered possible'),
  }
  const { maze } = view
  const { size } = maze
  const doors = new Set(maze.doors)
  const count = view.ai?.locationCount ?? 0
  const cells: (keyof typeof marks)[] = Array(size ** 2).fill('empty')
  for (const state of ['added', 'retained', 'eliminated'] as const) {
    for (const cell of view.ai?.change[state] ?? []) cells[cell] = state
  }
  // Tek aday kaldıysa konum bulunmuştur, şövalye orada çizilir
  const located = count === 1 ? [...view.ai!.change.added, ...view.ai!.change.retained][0] : undefined
  return <section className="panel belief-panel">
    <div className="panel-heading"><h2><Crosshair size={18} /> {t('aiTitle')}</h2><span className="mono dim">{size} × {size}</span></div>
    <div className="board-stage"><div className="maze-grid belief-grid" role="group" aria-label={t('aiTitle')}
      style={mazeStyle(size)}>
      {cells.map((state, cell) => {
        const door = doors.has(cell)
        const className = ['maze-cell', 'ai-cell', state, door ? 'maze-door' : '',
          isOpen(maze, cell, 'up') ? '' : 'border-up', isOpen(maze, cell, 'left') ? '' : 'border-left'].filter(Boolean).join(' ')
        return <div key={cell} className={className} role="img"
          aria-label={cellLabel(cell, size) + ', ' + (door ? t('door') : labels[state])}>
          {cell === party?.cell ? <DoorCelebration style={party.style} /> : door ? <Door /> : marks[state] && <span className="cell-mark" key={view.ai?.log.length}
            style={{ animationDelay: (cell * 7) % 12 * 18 + 'ms' }}>{marks[state]}</span>}
        </div>
      })}
      {located !== undefined && !party && <span className="walker" aria-hidden="true"
        style={{ width: 100 / size + '%', height: 100 / size + '%', left: located % size * 100 / size + '%', top: Math.floor(located / size) * 100 / size + '%' }}>
        <img key={view.commands.length} className={view.commands.at(-1)?.direction === 'left' ? 'facing-left' : undefined} src={run} alt="" draggable={false} />
      </span>}
    </div></div>
    <div className="board-tools">
    {steps}
    <p className="belief-count"><strong>{count}</strong> {say('olası konum', count === 1 ? 'possible position' : 'possible positions')}</p>
    <div className="reveal-legend belief-legend">
      <span className="door-key"><Door /> {t('door')}</span>
      <span><i className="added">+</i> {say('Yeni', 'New')}</span>
      <span><i className="retained">•</i> {say('Korunan', 'Retained')}</span>
      <span><i className="eliminated">×</i> {say('Elenen', 'Eliminated')}</span>
    </div>
    <p className="panel-copy">{say('Hamleler olası konumları tahmin eder. × işareti, taramanın elediği konumu gösterir.', 'Moves predict possible positions. A × marks a position ruled out by a scan.')}</p>
    <p className="hidden-note"><EyeOff size={15} /> {say('Gerçek konum ve gerçek çıkış koşu bitince açıklanır.', 'The true position and the real exit are revealed when the run ends.')}</p>
    </div>
  </section>
}
