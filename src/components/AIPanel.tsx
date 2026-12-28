import { Cpu, Crosshair, Layers3, Pause, Play, RotateCcw, SkipForward } from 'lucide-react'
import { SPEEDS } from '../state/useGame'
import type { useGame } from '../state/useGame'
import { AILogDetails, actionLabel } from './AIHistory'
import { t, useLanguage } from '../state/language'

export function AIPanel({ game, disabled }: { game: ReturnType<typeof useGame>; disabled: boolean }) {
  useLanguage()
  const { view, start, running, setRunning, speed, setSpeed, step } = game
  if (!view) return null
  const last = view.ai?.log.at(-1)
  const started = Boolean(last)
  return <section className="panel ai-panel">
    <div className="panel-heading"><h2><Cpu size={18} /> {t('autonomousAgent')}</h2>
      <span className={running ? 'tag ready' : 'tag'}>{running ? t('running') : started ? t('paused') : t('notStarted')}</span></div>
    <div className="ai-buttons">
      <button className="button primary" onClick={() => setRunning(!running)} disabled={disabled}>
        {running ? <Pause size={16} /> : <Play size={16} />}{running ? t('pause') : started ? t('resume') : t('aiStart')}
      </button>
      <button className="button secondary" onClick={step} disabled={disabled || running}><SkipForward size={16} /> {t('nextStep')}</button>
      <button className="button secondary" onClick={() => start(view.config, view.mode)} disabled={disabled}><RotateCcw size={16} /> {t('restart')}</button>
    </div>
    <div className="speed-control" role="group" aria-label="Playback speed">
      <span>{t('speed')}</span>
      {SPEEDS.map(value => <button key={value} aria-pressed={value === speed} onClick={() => setSpeed(value)}>{value}x</button>)}
    </div>
    <div className="ai-decision">
      <h3>{last ? 'Step ' + last.step + ' · ' + actionLabel(last) : t('noActions')}</h3>
      {last ? <AILogDetails entry={last} /> : <p>{t('noActionsText')}</p>}
    </div>
    <div className="ai-metrics">
      <div><Crosshair size={18} /><strong>{view.ai?.locationCount ?? 0}</strong><span>{t('possiblePositions')}</span></div>
      <div><Layers3 size={18} /><strong>{(view.ai?.hypothesisCount ?? 0).toLocaleString()}</strong><span>{t('candidateHistories')}</span></div>
      <div><Layers3 size={18} /><strong>{(view.ai?.eliminated ?? 0).toLocaleString()}</strong><span>{t('eliminatedByScans')}</span></div>
    </div>
  </section>
}
