// Aynı labirentte denenen algoritmaların karşılaştırması
import { FlaskConical, Play } from 'lucide-react'
import { ALGORITHMS } from '../config/algorithms'
import { Door } from './Door'
import { isOpen } from '../engine/movement'
import { say, t, useLanguage } from '../state/language'
import { ALGORITHM_IDS } from '../types/game'
import type { AlgorithmId, GameResult, GameView } from '../types/game'

interface Row {
  algorithm: AlgorithmId
  outcome: string
  won: boolean
  commands: number
  collisions: number | null
  scans: number
  restarts: number
  expanded: number
  frontier: number
}

export function finishedRow(result: GameResult): Row {
  return {
    algorithm: result.algorithm!,
    outcome: result.status === 'won' ? t('escapedYes') : t('escapedNo'),
    won: result.status === 'won',
    commands: result.commands,
    collisions: result.collisions,
    scans: result.scans,
    restarts: result.restarts,
    expanded: result.search!.expanded,
    frontier: result.search!.frontier,
  }
}

export function AttemptTable({ rows, falseExits }: { rows: readonly Row[]; falseExits: boolean }) {
  const language = useLanguage()
  const wins = rows.filter(row => row.won)
  const fewest = wins.length > 1 ? Math.min(...wins.map(row => row.commands)) : null
  return <div className="table-panel"><table>
    <thead><tr>
      <th scope="col">{t('algorithm')}</th><th scope="col">{t('outcome')}</th><th scope="col">{t('totalSteps')}</th>
      <th scope="col">{t('wallCollisions')}</th><th scope="col">{t('sensorActivations')}</th>
      {falseExits && <th scope="col">{t('falseExits')}</th>}
      <th scope="col">{t('expandedNodes')}</th><th scope="col">{t('peakMemory')}</th>
    </tr></thead>
    <tbody>{rows.map((row, index) => <tr key={index}>
      <th scope="row">{ALGORITHMS[row.algorithm].name}</th><td>{row.outcome}</td>
      <td>{row.won && row.commands === fewest ? <b className="accent">{row.commands} ★</b> : row.commands}</td>
      <td>{row.collisions ?? '?'}</td><td>{row.scans}</td>
      {falseExits && <td>{row.restarts}</td>}
      <td>{row.expanded.toLocaleString(language)}</td><td>{row.frontier.toLocaleString(language)}</td>
    </tr>)}</tbody>
  </table></div>
}

// Oyun sürerken: bu koşu ve aynı labirentteki önceki denemeler
export function LiveAttempts({ view, earlier }: { view: GameView; earlier: readonly GameResult[] }) {
  const language = useLanguage()
  if (!view.ai) return null
  const { algorithm, search } = view.ai
  const rows: Row[] = [{
    algorithm, outcome: t('inProgress'), won: false, commands: view.commands.length,
    // Çarpma sayısı koşu bitene kadar gizli
    collisions: null, scans: view.reports.length, restarts: view.restarts, ...search,
  }, ...earlier.map(finishedRow)]
  return <ol className="history-list live-attempts">{rows.map((row, index) => <li key={index}><div>
    <p className="live-attempt-name"><b>{ALGORITHMS[row.algorithm].name}</b><span className={index === 0 ? 'dim' : row.won ? 'accent' : 'wall-text'}>{row.outcome}</span></p>
    <dl>{([[t('totalSteps'), row.commands], [t('wallCollisions'), row.collisions ?? '?'], [t('sensorActivations'), row.scans], [t('expandedNodes'), row.expanded.toLocaleString(language)]] as const)
      .map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
  </div></li>)}</ol>
}

// Bir denemenin küçük rota haritası
function RouteMap({ result: { maze, movements, restartHistory } }: { result: GameResult }) {
  const { size } = maze
  const x = (cell: number) => cell % size
  const y = (cell: number) => Math.floor(cell / size)
  const point = (cell: number) => (x(cell) + 0.5) + ',' + (y(cell) + 0.5)
  const falls = new Map(restartHistory.map(event => [event.afterCommand, event.destination]))
  const routes: string[][] = [[point(maze.start)]]
  for (const move of movements) {
    routes.at(-1)!.push(point(move.to))
    const destination = falls.get(move.number)
    if (destination != null) routes.push([point(destination)])
  }
  const walls = maze.openings.map((_, cell) =>
    (isOpen(maze, cell, 'up') ? '' : 'M' + x(cell) + ' ' + y(cell) + 'h1')
    + (isOpen(maze, cell, 'left') ? '' : 'M' + x(cell) + ' ' + y(cell) + 'v1')).join('')
  return <svg className="route-map" viewBox={'-.1 -.1 ' + (size + .2) + ' ' + (size + .2)} role="img" aria-label={t('path')}>
    <rect className="start" x={x(maze.start)} y={y(maze.start)} width="1" height="1" />
    <rect className="exit" x={x(maze.exit)} y={y(maze.exit)} width="1" height="1" />
    {maze.falseExits.map(cell => <rect className="false" key={cell} x={x(cell)} y={y(cell)} width="1" height="1" />)}
    <path d={walls + 'M' + size + ' 0V' + size + 'H0'} />
    {routes.map((route, index) => <polyline key={index} points={route.join(' ')} />)}
  </svg>
}

// Sonuç ekranı: denenen algoritmaların rotaları ve henüz denenmeyenler
export function AttemptComparison({ attempts, latest, tryAlgorithm }: {
  attempts: readonly GameResult[]
  latest: GameResult
  tryAlgorithm: (algorithm: AlgorithmId) => void
}) {
  const language = useLanguage()
  const untried = ALGORITHM_IDS.filter(id => !attempts.some(attempt => attempt.algorithm === id))
  return <section className="panel attempts-panel">
    <div className="panel-heading"><h2><FlaskConical size={18} /> {t('attemptsTitle')}</h2>
      <span className="mono dim">{attempts.length} / {ALGORITHM_IDS.length}</span></div>
    <div className="attempt-routes">{attempts.map(attempt => <figure key={attempt.id} className={attempt.id === latest.id ? 'latest' : undefined}>
      <figcaption><strong>{ALGORITHMS[attempt.algorithm!].name}</strong>
        <span className={attempt.status === 'won' ? 'accent' : 'wall-text'}>
          {attempt.status === 'won' ? t('escapedYes') : t('escapedNo')} · {attempt.commands} {t('scanMoves')}</span></figcaption>
      <RouteMap result={attempt} />
    </figure>)}
      {untried.map(id => <button className="untried" key={id} title={ALGORITHMS[id].summary[language]} onClick={() => tryAlgorithm(id)}>
        <Door /><strong>{ALGORITHMS[id].name}</strong><span><Play size={14} /> {say('Bu labirentte dene', 'Try on this maze')}</span>
      </button>)}</div>
    <div className="reveal-legend"><span><i className="start" /> {t('start')}</span><span><i className="exit" /> {t('exit')}</span>
      {latest.maze.falseExits.length > 0 && <span><i className="false" /> {t('falseExit')}</span>}
      <span><i className="path" /> {t('path')}</span></div>
    <AttemptTable rows={attempts.map(finishedRow)} falseExits={latest.maze.falseExits.length > 0} />
    <p className="panel-copy">{attempts.length > 1 ? '★ ' + t('fewestMoves') + ' ' : ''}{t('metricsNote')}</p>
    {!untried.length && <p className="panel-copy"><b>{say('Bu labirentte tüm algoritmaları denediniz.', 'You have tried every algorithm on this maze.')}</b></p>}
  </section>
}
