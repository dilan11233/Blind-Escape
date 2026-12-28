import { ArrowRight, Flag, Grid2X2, Repeat2, Trophy, TriangleAlert } from 'lucide-react'
import { useState } from 'react'
import { DIFFICULTIES } from '../config/difficulty'
import { isOpen } from '../engine/movement'
import { AIHistory } from '../components/AIHistory'
import { Mascot } from '../components/Mascot'
import { resultComment } from '../config/mascot'
import type { GameMode, GameResult } from '../types/game'
import { t, useLanguage } from '../state/language'

function labelCell(cell: number, size: number) {
  return 'R' + (Math.floor(cell / size) + 1) + ' C' + (cell % size + 1)
}

function formatDuration(duration: number) {
  const seconds = Math.floor(duration)
  const minutes = Math.floor(seconds / 60)
  return minutes ? minutes + 'm ' + seconds % 60 + 's' : seconds + 's'
}

function MovementPath({ result: { maze, movements, restartHistory } }: { result: GameResult }) {
  const point = (cell: number) => (cell % maze.size + 0.5) + ',' + (Math.floor(cell / maze.size) + 0.5)
  const destinations = new Map(restartHistory.map(event => [event.afterCommand, event]))
  const routes: string[][] = [[point(maze.start)]]
  const jumps: string[] = []
  for (const move of movements) {
    routes.at(-1)!.push(point(move.to))
    const fall = destinations.get(move.number)
    if (!fall || fall.destination === null) continue
    jumps.push(point(fall.door) + ' ' + point(fall.destination))
    routes.push([point(fall.destination)])
  }
  return <svg className="movement-path" viewBox={'0 0 ' + maze.size + ' ' + maze.size} aria-hidden="true">
    {routes.map((route, index) => <polyline key={index} points={route.join(' ')} />)}
    {jumps.map((jump, index) => <polyline key={index} className="jump" points={jump} />)}
  </svg>
}

function MazeReveal({ result }: { result: GameResult }) {
  useLanguage()
  const [selectedScan, setSelectedScan] = useState(0)
  const { maze, predictions, movements, restartHistory } = result
  const snapshot = predictions.find(prediction => prediction.scan === selectedScan)
  const position = snapshot?.actual ?? result.position
  const selected = new Set(snapshot?.selected)
  const visited = new Set([maze.start, ...movements.map(move => move.to), ...restartHistory.flatMap(event => event.destination === null ? [] : [event.destination])])
  return (
    <section className="panel reveal-panel">
      <div className="panel-heading"><h2><Grid2X2 size={18} /> {t('mazeReveal')}</h2>
        {predictions.length > 0 && <label className="snapshot-select">{t('view')}
          <select value={selectedScan} onChange={event => setSelectedScan(Number(event.target.value))}>
            <option value={0}>{t('fullRun')}</option>
            {predictions.map(prediction => <option value={prediction.scan} key={prediction.scan}>Scan {prediction.scan}</option>)}
          </select>
        </label>}
      </div>
      <p className="panel-copy">{snapshot
        ? t('scan') + ' ' + snapshot.scan + ' · ' + t('actualLocation') + ' ' + labelCell(snapshot.actual, maze.size) + ' · ' + Math.round(snapshot.accuracy * 100) + '% ' + t('accuracy')
        : t('finalLocation') + ' ' + labelCell(position, maze.size) + ' · ' + t('mazeTrace')}</p>
      <div className="reveal-map"><div className="maze-grid reveal-grid" role="group" aria-label="Revealed maze" style={{ gridTemplateColumns: 'repeat(' + maze.size + ', 1fr)' }}>
        {maze.openings.map((_, cell) => {
          const state = cell === maze.exit ? 'exit' : maze.falseExits.includes(cell) ? 'false' : cell === maze.start ? 'start' : ''
          const found = result.status === 'won' && cell === maze.exit
          const actual = position === cell
          const marked = selected.has(cell)
          const crossed = !snapshot && visited.has(cell)
          const description = [labelCell(cell, maze.size), state === 'false' ? 'false exit' : state, actual ? snapshot ? 'actual position' : 'final position' : '',
            marked ? 'predicted' : '', crossed ? 'visited' : ''].filter(Boolean).join(', ')
          return <div key={cell} title={description} aria-label={description} role="img" className={[
            'maze-cell', 'reveal-cell', state, found ? 'found-exit' : '', actual ? 'actual' : '', marked ? 'marked' : '', crossed ? 'crossed' : '',
            isOpen(maze, cell, 'up') ? '' : 'border-up', isOpen(maze, cell, 'left') ? '' : 'border-left',
          ].filter(Boolean).join(' ')}>
            {state === 'exit' ? <Flag size="60%" /> : state === 'false' ? '×' : actual ? '●' : state === 'start' ? 'S' : crossed ? '·' : null}
          </div>
        })}
      </div>
        {!snapshot && <MovementPath result={result} />}
      </div>
      <div className="reveal-legend"><span><i className="start" /> {t('start')}</span><span><i className="exit" /> {t('exit')}</span>
        {maze.falseExits.length > 0 && <span><i className="false" /> {t('falseExit')}</span>}
        {snapshot ? <span><i className="marked" /> {t('predicted')}</span> : <><span><i className="crossed" /> {t('visited')}</span><span><i className="path" /> {t('path')}</span></>}
        <span><i className="actual" /> {snapshot ? t('actualLocation') : t('finalPosition')}</span>
      </div>
    </section>
  )
}

export function Results({ result, replay, statistics }: {
  result: GameResult
  replay: (mode: GameMode) => void
  statistics: () => void
}) {
  useLanguage()
  const won = result.status === 'won'
  const items = [
    [t('totalSteps'), result.commands], [t('successfulMoves'), result.successes], [t('wallCollisions'), result.collisions],
    [t('sensorActivations'), result.scans], [t('randomRestarts'), result.restarts], [t('completionTime'), formatDuration(result.durationSeconds)],
    [t('finalScore'), result.score.toLocaleString()], [t('predictionAccuracy'), result.mode === 'ai' ? '—' : (result.accuracy * 100).toFixed(1) + '%'],
  ]
  const falls = new Map(result.restartHistory.map(event => [event.afterCommand, event]))
  return (
    <main className="shell contained results-page">
      <div className="page-heading">
        <span className={'eyebrow' + (won ? '' : ' wall-text')}>{won ? <Trophy size={16} /> : <TriangleAlert size={16} />}
          {won ? t('victory') : t('defeat')} · {DIFFICULTIES[result.difficulty].label.toUpperCase()} · {result.mode.toUpperCase()}
        </span>
        <h1>{won ? result.mode === 'ai' ? t('aiEscaped') : t('youEscaped') : t('lostInDark')}<span>.</span></h1>
        <p>{won ? t('victoryText')
          : result.reason === 'restarts' ? t('defeatRestartText') : t('defeatBudgetText')}</p>
      </div>
      <Mascot className="mascot-row" motion={won ? 'bounce' : 'float'} line={resultComment(result)} />
      <div className="result-metrics">{items.map(([label, value]) => <div className="panel result-metric" key={label}><span>{label}</span><strong>{value}</strong></div>)}</div>
      <div className="result-layout">
        <MazeReveal result={result} />
        <section className="panel history-panel">
          <div className="panel-heading"><h2>{t('movementReplay')}</h2><span className="mono dim">{result.commands} {t('commands')}</span></div>
          <ol className="history-list result-history">
            {result.movements.map(move => {
              const fall = falls.get(move.number)
              return <li key={move.number}>
                <span className="mono dim">#{move.number}</span><div><b className="capitalize">{move.direction}</b>
                  <p>{labelCell(move.from, result.maze.size)} → {labelCell(move.to, result.maze.size)}</p>
                  {fall && <p className="wall-text">{fall.destination === null
                    ? t('falseExitReplay') + ' · ' + t('runTerminated')
                    : t('falseExitReplay') + ' · ' + t('restartedAt') + ' ' + labelCell(fall.destination, result.maze.size)}</p>}
                </div>
                <span className={move.success ? 'accent' : 'wall-text'}>{move.success ? t('moved') : t('blockedShort')}</span>
              </li>
            })}
          </ol>
        </section>
      </div>
      {result.aiLog.length > 0 && <div className="history-grid"><AIHistory log={result.aiLog} /></div>}
      <div className="page-actions flex flex-wrap gap-3">
        <button className="button primary" onClick={() => replay(result.mode)}><Repeat2 size={17} /> {t('playAgain')}</button>
        <button className="button secondary" onClick={statistics}>{t('viewStatistics')} <ArrowRight size={16} /></button>
      </div>
    </main>
  )
}
