// Kâhin kontrolleri: algoritma seçimi, başlat/duraklat, adım, hız
import { Crosshair, Layers3, Pause, Play, RotateCcw, SkipForward } from 'lucide-react'
import orb from '../assets/scene/orb.svg'
import { SPEEDS } from '../state/useGame'
import type { useGame } from '../state/useGame'
import { AILogDetails, actionLabel } from './AIHistory'
import { ALGORITHMS } from '../config/algorithms'
import { ALGORITHM_IDS } from '../types/game'
import type { AlgorithmId } from '../types/game'
import { say, t, useLanguage } from '../state/language'

export function AIPanel({ game, disabled }: { game: ReturnType<typeof useGame>; disabled: boolean }) {
  const language = useLanguage()
  const { view, start, rematch, running, setRunning, speed, setSpeed, step } = game
  if (!view) return null
  const last = view.ai?.log.at(-1)
  const started = Boolean(last)
  return <section className="panel ai-panel">
    <div className="panel-heading"><h2><img src={orb} width={34} height={34} alt="" /> {t('autonomousAgent')}</h2>
      <span className={running ? 'tag ready' : 'tag'}>{running ? t('running') : started ? t('paused') : t('notStarted')}</span></div>
    {view.ai && <label className="algorithm-select">{t('switchAlgorithm')}
      <select value={view.ai.algorithm} disabled={disabled} onChange={event => rematch(event.target.value as AlgorithmId)}>
        {ALGORITHM_IDS.map(id => <option value={id} key={id}>{ALGORITHMS[id].name}</option>)}
      </select>
      <small>{ALGORITHMS[view.ai.algorithm].summary[language]}</small>
    </label>}
    <div className="ai-buttons">
      <button className="button primary" onClick={() => setRunning(!running)} disabled={disabled}>
        {running ? <Pause size={16} /> : <Play size={16} />}{running ? t('pause') : started ? t('resume') : t('aiStart')}
      </button>
      <button className="button secondary" onClick={step} disabled={disabled || running}><SkipForward size={16} /> {t('nextStep')}</button>
      <button className="button secondary" onClick={() => start(view.config, view.mode, view.ai?.algorithm)} disabled={disabled}><RotateCcw size={16} /> {t('newMaze')}</button>
    </div>
    <div className="speed-control" role="group" aria-label={t('speed')}>
      <span>{t('speed')}</span>
      {SPEEDS.map(value => <button key={value} aria-pressed={value === speed} onClick={() => setSpeed(value)}>{value}x</button>)}
    </div>
    <div className="ai-metrics">
      <div><Crosshair size={18} /><strong>{view.ai?.locationCount ?? 0}</strong><span>{t('possiblePositions')}</span></div>
      <div><Layers3 size={18} /><strong>{(view.ai?.hypothesisCount ?? 0).toLocaleString(language)}</strong><span>{t('candidateHistories')}</span></div>
      <div><Layers3 size={18} /><strong>{(view.ai?.eliminated ?? 0).toLocaleString(language)}</strong><span>{t('eliminatedByScans')}</span></div>
    </div>
    {view.ai && <p className="search-totals">{t('expandedNodes')}: <b>{view.ai.search.expanded.toLocaleString(language)}</b>
      {' · '}{t('peakMemory')}: <b>{view.ai.search.frontier.toLocaleString(language)}</b></p>}
    <div className="ai-decision">
      <h3>{last ? say('Adım ', 'Step ') + last.step + ' · ' + actionLabel(last) : t('noActions')}</h3>
      {last ? <AILogDetails entry={last} /> : <p>{t('noActionsText')}</p>}
    </div>
  </section>
}
