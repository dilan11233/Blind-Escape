import { Crosshair, DoorOpen, EyeOff } from 'lucide-react'
import { isOpen } from '../engine/movement'
import type { GameView } from '../types/game'
import { t, useLanguage } from '../state/language'

const states = {
  added: { mark: '+', label: 'newly possible' },
  retained: { mark: '•', label: 'still possible' },
  eliminated: { mark: '×', label: 'just eliminated' },
  empty: { mark: '', label: 'not considered possible' },
}

/** Overlays the agent's belief state on the public maze map. */
export function AIBeliefGrid({ view }: { view: GameView }) {
  useLanguage()
  const { maze } = view
  const { size } = maze
  const doors = new Set(maze.doors)
  const count = view.ai?.locationCount ?? 0
  const cells: (keyof typeof states)[] = Array(size ** 2).fill('empty')
  for (const state of ['added', 'retained', 'eliminated'] as const) {
    for (const cell of view.ai?.change[state] ?? []) cells[cell] = state
  }
  return <section className="panel belief-panel">
    <div className="panel-heading"><h2><Crosshair size={18} /> {t('aiTitle')}</h2><span className="mono dim">{size} × {size}</span></div>
    <p className="belief-count"><strong>{count}</strong> possible {count === 1 ? 'position' : 'positions'}</p>
    <div className="maze-grid belief-grid" role="group" aria-label="AI belief state"
      style={{ gridTemplateColumns: 'repeat(' + size + ', minmax(0, 1fr))' }}>
      {cells.map((state, cell) => {
        const door = doors.has(cell)
        const className = ['maze-cell', 'ai-cell', state, door ? 'maze-door' : '',
          isOpen(maze, cell, 'up') ? '' : 'border-up', isOpen(maze, cell, 'left') ? '' : 'border-left'].filter(Boolean).join(' ')
        return <div key={cell} className={className} role="img"
          aria-label={'Row ' + (Math.floor(cell / size) + 1) + ', column ' + (cell % size + 1) + ', ' + (door ? 'door' : states[state].label)}>
          {door ? <DoorOpen size="52%" aria-hidden="true" /> : states[state].mark}
        </div>
      })}
    </div>
    <div className="reveal-legend belief-legend">
      <span className="door-key"><DoorOpen size={16} /> Door</span>
      <span><i className="added">+</i> New</span>
      <span><i className="retained">•</i> Retained</span>
      <span><i className="eliminated">×</i> Eliminated</span>
    </div>
    <p className="panel-copy">Highlights come directly from the agent’s belief state and update after every action.</p>
    <p className="hidden-note"><EyeOff size={15} /> The true position and the real exit are revealed when the run ends.</p>
  </section>
}
