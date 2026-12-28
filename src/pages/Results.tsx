// Sonuç ekranı: gerçek yol, kapılar, puan ve algoritma karşılaştırması
import { ArrowRight, Grid2X2, Repeat2 } from 'lucide-react'
import { useState } from 'react'
import laugh from '../assets/knight/laugh.svg'
import { Door, OpeningDoor } from '../components/Door'
import { Embers } from '../components/DungeonScene'
import { mazeStyle } from '../components/mazeStyle'
import { Particles } from '../components/Particles'
import hall from '../assets/scene/hall.svg'
import skull from '../assets/scene/skull.svg'
import trophy from '../assets/scene/trophy.svg'
import { AttemptComparison } from '../components/Attempts'
import { ALGORITHMS } from '../config/algorithms'
import { isOpen } from '../engine/movement'
import { AIHistory } from '../components/AIHistory'
import { RunMetrics } from '../components/RunMetrics'
import { Mascot } from '../components/Mascot'
import { resultComment } from '../config/mascot'
import type { AlgorithmId, GameMode, GameResult } from '../types/game'
import { say, t, useLanguage } from '../state/language'

function labelCell(cell: number, size: number) {
  return say('S', 'R') + (Math.floor(cell / size) + 1) + say(' K', ' C') + (cell % size + 1)
}

// Gerçek rotayı çizer, kesikli çizgiler yeniden başlamalardır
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

// Labirentin açılmış hali: gerçek çıkış, sahte kapılar, gezilen kareler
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
            {predictions.map(prediction => <option value={prediction.scan} key={prediction.scan}>{t('scan')} {prediction.scan}</option>)}
          </select>
        </label>}
      </div>
      <p className="panel-copy">{snapshot
        ? t('scan') + ' ' + snapshot.scan + ' · ' + t('actualLocation') + ' ' + labelCell(snapshot.actual, maze.size) + ' · ' + Math.round(snapshot.accuracy * 100) + '% ' + t('accuracy')
        : t('finalLocation') + ' ' + labelCell(position, maze.size) + ' · ' + t('mazeTrace')}</p>
      <div className="reveal-map"><div className="maze-grid reveal-grid" role="group" aria-label={t('mazeReveal')} style={mazeStyle(maze.size)}>
        {maze.openings.map((_, cell) => {
          const state = cell === maze.exit ? 'exit' : maze.falseExits.includes(cell) ? 'false' : cell === maze.start ? 'start' : ''
          const found = result.status === 'won' && cell === maze.exit
          const actual = position === cell
          const marked = selected.has(cell)
          const crossed = !snapshot && visited.has(cell)
          const description = [labelCell(cell, maze.size), state && t(state === 'false' ? 'falseExit' : state), actual ? snapshot ? t('actualLocation') : t('finalPosition') : '',
            marked ? t('predicted') : '', crossed ? t('visited') : ''].filter(Boolean).join(', ')
          return <div key={cell} title={description} aria-label={description} role="img" className={[
            'maze-cell', 'reveal-cell', state, found ? 'found-exit' : '', actual ? 'actual' : '', marked ? 'marked' : '', crossed ? 'crossed' : '',
            isOpen(maze, cell, 'up') ? '' : 'border-up', isOpen(maze, cell, 'left') ? '' : 'border-left',
          ].filter(Boolean).join(' ')}>
            {found ? <img src={laugh} alt="" draggable={false} /> : state === 'exit' || state === 'false' ? <Door /> : actual ? '●' : state === 'start' ? 'S' : crossed ? '·' : null}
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

export function Results({ result, replay, statistics, attempts, tryAlgorithm }: {
  result: GameResult
  replay: (mode: GameMode) => void
  statistics: () => void
  attempts: readonly GameResult[]
  tryAlgorithm: (algorithm: AlgorithmId) => void
}) {
  const language = useLanguage()
  const won = result.status === 'won'
  const falls = new Map(result.restartHistory.map(event => [event.afterCommand, event]))
  return (
    <main className="shell contained results-page">
      {won && <Particles kind="rain" />}
      <section className={'result-hero scene-dark' + (won ? '' : ' lost')}>
        <div className="result-copy">
        <span className={'eyebrow' + (won ? '' : ' wall-text')}><img src={won ? trophy : skull} width={34} height={34} alt="" />
          {won ? t('victory') : t('defeat')} · {t(result.difficulty).toLocaleUpperCase(language)} · {result.mode === 'ai' ? t('aiMode') : t('playerMode')}
          {result.algorithm && ' · ' + ALGORITHMS[result.algorithm].name}
        </span>
        <h1>{won ? result.mode === 'ai' ? t('aiEscaped') : t('youEscaped') : t('lostInDark')}<span>.</span></h1>
        <p>{won ? t('victoryText')
          : result.reason === 'restarts' ? t('defeatRestartText') : t('defeatBudgetText')}</p>
        <div className="flex flex-wrap gap-3">
          <button className="button primary" onClick={() => replay(result.mode)}><Repeat2 size={17} /> {t('playAgain')}</button>
          <button className="button secondary" onClick={statistics}>{t('viewStatistics')} <ArrowRight size={16} /></button>
        </div>
        </div>
        <div className="result-stage">
          <img className="scene-hall" src={hall} alt="" />
          {won ? <OpeningDoor /> : <span className="opening-door"><Door /></span>}
          {won && <Embers />}
          <Mascot motion={won ? 'bounce' : 'float'} line={resultComment(result)} />
        </div>
      </section>
      <RunMetrics result={result} />
      {result.mode === 'ai' && <AttemptComparison attempts={attempts} latest={result} tryAlgorithm={tryAlgorithm} />}
      <div className="result-layout">
        <MazeReveal result={result} />
        <section className="panel history-panel">
          <div className="panel-heading"><h2>{t('movementReplay')}</h2><span className="mono dim">{result.commands} {t('commands')}</span></div>
          <ol className="history-list result-history">
            {result.movements.map(move => {
              const fall = falls.get(move.number)
              return <li key={move.number}>
                <span className="mono dim">#{move.number}</span><div><b>{t(move.direction)}</b>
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
    </main>
  )
}
