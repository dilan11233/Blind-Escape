import { useState } from 'react'
import { Check, Crosshair, DoorOpen, Grid2X2, Save, Sparkles, X } from 'lucide-react'
import { isOpen } from '../engine/movement'
import { DIRECTIONS } from '../types/game'
import type { CellMark, GameView } from '../types/game'
import { t, useLanguage } from '../state/language'

export function BeliefGrid({ view, toggle, clear, hint, submit, disabled }: {
  view: GameView
  toggle: (cell: number, mark: CellMark) => void
  clear: () => void
  hint?: () => void
  submit: () => void
  disabled: boolean
}) {
  useLanguage()
  const tools = {
    added: { label: t('possibleLabel'), symbol: '+' },
    retained: { label: t('likelyLabel'), symbol: '•' },
    eliminated: { label: t('excludedLabel'), symbol: '×' },
  }
  const { maze, predictions, activeReport, predictionSubmitted, predictionSnapshots } = view
  const { size, openings } = maze
  const [tool, setTool] = useState<CellMark>('added')
  const doors = new Set(maze.doors)
  const lastPrediction = predictionSnapshots.at(-1)
  const historicalCells = new Set(lastPrediction?.selected ?? [])
  return (
    <section className="panel belief-panel">
      <div className="panel-heading"><h2><Grid2X2 size={18} /> {t('mazeMap')}</h2><span className="mono dim">{size} × {size}</span></div>
      <div className="tactical-tip">
        <span className="signal-dot" />
        <p>{activeReport
          ? t('sensorLiveTip')
          : t('sensorIdleTip')}</p>
      </div>
      <div className="maze-grid belief-grid" role="group" aria-label="Maze layout"
        style={{ gridTemplateColumns: 'repeat(' + size + ', minmax(0, 1fr))' }}>
        {openings.map((_, cell) => {
          const mark = view.marks.get(cell)
          const historical = !mark && historicalCells.has(cell)
          const door = doors.has(cell)
          const label = 'Row ' + (Math.floor(cell / size) + 1) + ', column ' + (cell % size + 1) + (door ? ', door' : '')
          const walls = DIRECTIONS.filter(direction => !isOpen(maze, cell, direction))
          const description = walls.length ? 'Walls: ' + walls.join(', ') : 'Open on all sides'
          const className = [
            'maze-cell', 'belief-cell', door ? 'maze-door' : '', mark && 'ai-cell', mark,
            historical ? 'prediction-trace' : '',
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
        <span className="door-key"><DoorOpen size={16} /> {t('door')}</span>
        {historicalCells.size > 0 && <span className="prediction-trace-key"><i /> {t('predictionTrace')}</span>}
        <span><b>{predictions.length}</b> {t('selected')}</span>
        <button className="text-button" onClick={clear} disabled={disabled || !view.marks.size}><X size={15} /> {t('clearAll')}</button>
      </div>
      {view.hint.candidates.length > 0 && <div className="hint-confidence">
        <Crosshair size={16} />
        <span><b>{view.hint.candidates.length}</b> {t('likelyPositions')}</span>
        <Sparkles size={15} />
      </div>}
      {view.mode === 'player' && <button className="button hint-button" onClick={() => hint?.()}
        disabled={disabled || view.hint.charges === 0}>
        <Crosshair size={16} />
        {view.hint.charges > 0 ? t('autoAnalyze') : t('hintDepleted')}
        <span>{view.hint.charges} / 2</span>
      </button>}
      {activeReport && <div className="prediction-foot">
        <button className="button secondary small" disabled={disabled || predictionSubmitted} onClick={submit}>
          {predictionSubmitted ? <Check size={15} /> : <Save size={15} />}
          {predictionSubmitted ? t('predictionSaved') : t('savePrediction')}
        </button>
        <p>{t('savedNextMove')}</p>
      </div>}
      {predictionSnapshots.length > 0 && <div className="prediction-history">
        <div className="prediction-history-heading"><span>{t('scanPredictions')}</span><b>{predictionSnapshots.length}</b></div>
        {[...predictionSnapshots].reverse().slice(0, 4).map(snapshot => (
          <div className="prediction-snapshot" key={snapshot.scan}>
            <span>{t('scan')} #{snapshot.scan}</span>
            <b>{snapshot.selected.length} {t('cells')}</b>
            <strong>{Math.round(snapshot.accuracy * 100)}%</strong>
          </div>
        ))}
      </div>}
    </section>
  )
}
