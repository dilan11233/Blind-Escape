import { useState } from 'react'
import { Check, DoorOpen, Grid2X2, Save, X } from 'lucide-react'
import { isOpen } from '../engine/movement'
import { DIRECTIONS } from '../types/game'
import type { CellMark, GameView } from '../types/game'

const tools = {
  added: { label: 'New', symbol: '+' },
  retained: { label: 'Retained', symbol: '•' },
  eliminated: { label: 'Eliminated', symbol: '×' },
}

export function BeliefGrid({ view, toggle, clear, submit, disabled }: {
  view: GameView
  toggle: (cell: number, mark: CellMark) => void
  clear: () => void
  submit: () => void
  disabled: boolean
}) {
  const { maze, predictions, activeReport, predictionSubmitted } = view
  const { size, openings } = maze
  const [tool, setTool] = useState<CellMark>('added')
  const doors = new Set(maze.doors)
  return (
    <section className="panel belief-panel">
      <div className="panel-heading"><h2><Grid2X2 size={18} /> Maze map</h2><span className="mono dim">{size} × {size}</span></div>
      <p className="panel-copy">Compare the sensor with the maze and select your possible locations.</p>
      <div className="maze-grid belief-grid" role="group" aria-label="Maze layout"
        style={{ gridTemplateColumns: 'repeat(' + size + ', minmax(0, 1fr))' }}>
        {openings.map((_, cell) => {
          const mark = view.marks.get(cell)
          const door = doors.has(cell)
          const label = 'Row ' + (Math.floor(cell / size) + 1) + ', column ' + (cell % size + 1) + (door ? ', door' : '')
          const walls = DIRECTIONS.filter(direction => !isOpen(maze, cell, direction))
          const description = walls.length ? 'Walls: ' + walls.join(', ') : 'Open on all sides'
          const className = [
            'maze-cell', 'belief-cell', door ? 'maze-door' : '', mark && 'ai-cell', mark,
            isOpen(maze, cell, 'up') ? '' : 'border-up', isOpen(maze, cell, 'left') ? '' : 'border-left',
          ].filter(Boolean).join(' ')
          const icon = door ? <DoorOpen size="52%" aria-hidden="true" /> : mark && tools[mark].symbol
          return <label className={className} key={cell}>
            <input type="checkbox" disabled={disabled} checked={mark === tool} onChange={() => toggle(cell, tool)}
              aria-label={label} aria-description={mark ? description + ', ' + tools[mark].label : description} />
            {icon}
          </label>
        })}
      </div>
      <div className="reveal-legend belief-legend mark-tools" role="group" aria-label="Cell markers">
        {(['added', 'retained', 'eliminated'] as const).map(mark => (
          <button key={mark} type="button" aria-pressed={tool === mark} disabled={disabled} onClick={() => setTool(mark)}>
            <i className={mark}>{tools[mark].symbol}</i> {tools[mark].label}
          </button>
        ))}
      </div>
      <div className="belief-foot">
        <span className="door-key"><DoorOpen size={16} /> Door</span>
        <span><b>{predictions.length}</b> selected</span>
        <button className="text-button" onClick={clear} disabled={disabled || !view.marks.size}><X size={15} /> Clear all</button>
      </div>
      {activeReport && <div className="prediction-foot">
        <button className="button secondary small" disabled={disabled || predictionSubmitted} onClick={submit}>
          {predictionSubmitted ? <Check size={15} /> : <Save size={15} />}
          {predictionSubmitted ? 'Prediction saved' : 'Save scan prediction'}
        </button>
        <p>Your latest selection is saved for this scan when you submit your next move.</p>
      </div>}
    </section>
  )
}
