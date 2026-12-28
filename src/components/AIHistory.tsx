import { useEffect, useRef } from 'react'
import { Radio, Terminal } from 'lucide-react'
import { DIRECTIONS } from '../types/game'
import type { AILogEntry } from '../types/game'
import { directionIcon } from './MovementControls'
import { t, useLanguage } from '../state/language'

export function actionLabel({ action }: AILogEntry) {
  return action.direction ? t(action.direction) : t('activateSensor')
}

function observation({ event, report, after, cost }: AILogEntry): string {
  if (report) {
    const blocked = report.outcomes.filter(outcome => !outcome.success).length
    const walls = DIRECTIONS.filter(direction => report.walls[direction])
    return 'Walls: ' + (walls.join(', ') || 'none') + '. Moves since last scan: '
      + (report.outcomes.length - blocked) + ' succeeded, ' + blocked + ' blocked.'
  }
  switch (event) {
    case 'false-exit': return 'Fake exit! Cost ' + cost + ' moves in total. '
      + (after === null ? 'The run ended.' : 'The agent restarted at an unknown cell.')
    case 'escaped': return 'Reached the real exit.'
    case 'out-of-moves': return 'The movement budget ran out.'
    default: return 'None. The result stays unknown until the next scan.'
  }
}

function reportLabel(event: AILogEntry['event']) {
  if (event === 'scanned') return 'Scan filtering'
  if (event === 'submitted') return 'Prediction'
  return 'Positions'
}

export function AILogDetails({ entry }: { entry: AILogEntry }) {
  const { action, event, before, after, added, retained, eliminated, remaining } = entry
  return <dl className="log-details">
    <div><dt>Why</dt><dd>{action.explanation}</dd></div>
    <div><dt>Observed</dt><dd className={event === 'false-exit' || event === 'out-of-moves' ? 'wall-text' : event === 'submitted' ? '' : 'accent'}>{observation(entry)}</dd></div>
    <div><dt>{reportLabel(event)}</dt><dd>{before} → {after ?? 'run over'}
      {after !== null && (event === 'false-exit' ? ' (belief state reset)'
        : ' (' + added + ' new, ' + retained + ' retained, ' + (event === 'scanned'
          ? eliminated + ' eliminated' : (entry.vacated ?? eliminated) + ' vacated') + ')')}
      {!!entry.converged && <span> · Histories share {entry.converged} {entry.converged === 1 ? 'cell' : 'cells'}.</span>}</dd></div>
    <div><dt>Moves left</dt><dd>{remaining}</dd></div>
  </dl>
}

export function AIHistory({ log }: { log: readonly AILogEntry[] }) {
  useLanguage()
  const list = useRef<HTMLOListElement>(null)
  const following = useRef(true)
  // Keep the newest step in view unless the user has scrolled up to review.
  useEffect(() => {
    if (list.current && following.current) list.current.scrollTop = list.current.scrollHeight
  }, [log.length])
  return <section className="panel history-panel ai-history">
    <div className="panel-heading"><h2><Terminal size={18} /> AI action history</h2><span className="mono dim">{log.length}</span></div>
    {log.length ? <ol className="history-list ai-log" ref={list} tabIndex={0} aria-label="AI actions, oldest first" onScroll={event => {
      const { scrollHeight, scrollTop, clientHeight } = event.currentTarget
      following.current = scrollHeight - scrollTop - clientHeight < 40
    }}>
      {log.map(entry => {
        const Icon = entry.action.direction ? directionIcon[entry.action.direction] : Radio
        return <li key={entry.step}><span className="mono dim">#{String(entry.step).padStart(2, '0')}</span>
          <div><b className="history-direction"><Icon size={15} /> {actionLabel(entry)}</b><AILogDetails entry={entry} /></div></li>
      })}
    </ol> : <p className="panel-copy">Start the AI or step once to see its decisions.</p>}
  </section>
}
