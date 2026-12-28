// Oyuncu modunun haritası: kareleri işaretleme, analiz ve tahmin kaydetme
import { useState } from 'react'
import type { ReactNode } from 'react'
import { Check, Crosshair, Grid2X2, Save, Sparkles, X } from 'lucide-react'
import { DoorCelebration } from './Celebration'
import type { Party } from './Celebration'
import { Door } from './Door'
import { mazeStyle } from './mazeStyle'
import { MarkPop } from './MarkPop'
import { isOpen } from '../engine/movement'
import { DIRECTIONS } from '../types/game'
import type { CellMark, GameView } from '../types/game'
import { cellLabel, say, t, useLanguage } from '../state/language'

export function BeliefGrid({ view, toggle, clear, hint, submit, disabled, party = null, steps }: {
  view: GameView
  toggle: (cell: number, mark: CellMark) => void
  clear: () => void
  hint?: () => void
  submit: () => void
  disabled: boolean
  party?: Party | null
  steps?: ReactNode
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
  const [pop, setPop] = useState<{ cell: number | null; mark: CellMark; count: number }>({ cell: null, mark: 'added', count: 0 })
  const doors = new Set(maze.doors)
  const lastPrediction = predictionSnapshots.at(-1)
  const historicalCells = new Set(lastPrediction?.selected ?? [])
  return (
    <section className="panel belief-panel">
      <div className="panel-heading"><h2><Grid2X2 size={18} /> {t('mazeMap')}</h2><span className="mono dim">{size} × {size}</span></div>
      <div className="board-stage"><div className="maze-grid belief-grid" role="group" aria-label={t('mazeMap')}
        style={mazeStyle(size)}>
        {openings.map((_, cell) => {
          const mark = view.marks.get(cell)
          const historical = !mark && historicalCells.has(cell)
          const door = doors.has(cell)
          const label = cellLabel(cell, size) + (door ? ', ' + t('door') : '')
          const walls = DIRECTIONS.filter(direction => !isOpen(maze, cell, direction))
          const description = walls.length ? say('Duvarlar: ', 'Walls: ') + walls.map(direction => t(direction)).join(', ') : say('Her yönü açık', 'Open on all sides')
          const className = [
            'maze-cell', 'belief-cell', door ? 'maze-door' : '', mark && 'ai-cell', mark,
            historical ? 'prediction-trace' : '',
            isOpen(maze, cell, 'up') ? '' : 'border-up', isOpen(maze, cell, 'left') ? '' : 'border-left',
          ].filter(Boolean).join(' ')
          const icon = cell === party?.cell ? <DoorCelebration style={party.style} /> : door ? <Door /> : mark && <span className="cell-mark" key={mark}>{tools[mark].symbol}</span>
          return <label className={className} key={cell}>
            <input type="checkbox" disabled={disabled} checked={mark === tool} onChange={() => {
              toggle(cell, tool)
              setPop(previous => ({ cell: mark === tool ? null : cell, mark: tool, count: previous.count + 1 }))
            }}
              aria-label={label} aria-description={mark ? description + ', ' + tools[mark].label : description} />
            {icon}
            {pop.cell === cell && !party && <MarkPop key={pop.count} mark={pop.mark} count={pop.count} />}
          </label>
        })}
      </div></div>
      <div className="board-tools">
      {steps}
      <div className="tactical-tip">
        <span className="signal-dot" />
        <p>{activeReport
          ? t('sensorLiveTip')
          : t('sensorIdleTip')}</p>
      </div>
      <div className="reveal-legend belief-legend mark-tools" role="group" aria-label={say('Kare işaretleri', 'Cell markers')}>
        {(['added', 'retained', 'eliminated'] as const).map(mark => (
          <button key={mark} type="button" aria-pressed={tool === mark} disabled={disabled} onClick={() => setTool(mark)}>
            <i className={mark}>{tools[mark].symbol}</i> {tools[mark].label}
          </button>
        ))}
      </div>
      <div className="belief-foot">
        <span className="door-key"><Door /> {t('door')}</span>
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
      </div>
    </section>
  )
}
