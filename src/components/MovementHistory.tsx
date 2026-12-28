import { List, Radio } from 'lucide-react'
import type { GameView } from '../types/game'
import { AIHistory } from './AIHistory'
import { directionIcon } from './MovementControls'
import { t, useLanguage } from '../state/language'

export function MovementHistory({ view }: { view: GameView }) {
  useLanguage()
  return (
    <div className={'history-grid' + (view.mode === 'ai' ? ' ai-history-grid' : '')}>
      {view.mode === 'ai' ? <AIHistory log={view.ai?.log ?? []} /> : <section className="panel history-panel">
        <div className="panel-heading"><h2><List size={18} /> {t('commandHistory')}</h2><span className="mono dim">{view.commands.length}</span></div>
        {view.commands.length ? <ol className="history-list" reversed>
          {[...view.commands].reverse().map(command => {
            const Icon = directionIcon[command.direction]
            return <li key={command.number}><span className="mono dim">#{String(command.number).padStart(2, '0')}</span>
              <span className="history-direction"><Icon size={15} /> {t(command.direction)}</span><span className="dim">{t('submitted')}</span></li>
          })}
        </ol> : <p className="panel-copy">{t('noCommands')}</p>}
      </section>}
      <section className="panel history-panel">
        <div className="panel-heading"><h2><Radio size={18} /> {t('sensorReports')}</h2><span className="mono dim">{view.reports.length}</span></div>
        {view.reports.length ? <div className="history-list">
          {[...view.reports].reverse().map((report, index) => <details key={report.number} open={index === 0 || undefined}>
            <summary>Scan {String(report.number).padStart(2, '0')} <span className="dim">After command {report.afterCommand}</span></summary>
            <p className="report-walls">{Object.entries(report.walls).map(([direction, wall]) =>
              <span key={direction}>{direction} <b className={wall ? 'wall-text' : 'accent'}>{wall ? 'wall' : 'open'}</b></span>)}</p>
            <ol>
              {report.outcomes.map(outcome => <li key={outcome.number}>
                <span className="mono dim">#{outcome.number}</span><span className="history-direction">{outcome.direction}</span>
                <span className={outcome.success ? 'accent' : 'wall-text'}>{outcome.success ? 'Successful' : 'Blocked'}</span>
              </li>)}
            </ol>
          </details>)}
        </div> : <p className="panel-copy">{t('noReports')}</p>}
      </section>
    </div>
  )
}
