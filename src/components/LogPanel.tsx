import { useState } from 'react'
import type { Direction, GameResult, GameView } from '../types/game'
import { AILogList } from './AIHistory'
import { LiveAttempts } from './Attempts'
import { directionIcon } from './MovementControls'
import { say, t, useLanguage } from '../state/language'

type Tab = 'log' | 'reports' | 'attempts'

// Sağdaki sekmeli panel: günlük/komutlar, sensör raporları ve önceki denemeler
export function LogPanel({ view, attempts }: { view: GameView; attempts: readonly GameResult[] }) {
  useLanguage()
  const [selected, setSelected] = useState<Tab>('log')
  const earlier = view.ai ? attempts.filter(attempt => attempt.algorithm !== view.ai!.algorithm) : []
  const tabs: [Tab, string, number][] = [
    ['log', view.ai ? say('Günlük', 'Log') : say('Komutlar', 'Commands'), view.ai ? view.ai.log.length : view.commands.length],
    ['reports', say('Raporlar', 'Reports'), view.reports.length],
  ]
  if (earlier.length) tabs.push(['attempts', say('Denemeler', 'Runs'), earlier.length])
  const tab = tabs.some(([id]) => id === selected) ? selected : 'log'
  return <section className="panel history-panel log-panel">
    <div className="log-tabs" role="group" aria-label={say('Kayıtlar', 'Records')}>
      {tabs.map(([id, label, count]) => <button key={id} aria-pressed={tab === id} onClick={() => setSelected(id)}>{label} <span>{count}</span></button>)}
    </div>
    {tab === 'attempts' ? <LiveAttempts view={view} earlier={earlier} />
      : tab === 'reports' ? <Reports view={view} />
        : view.ai ? <AILogList log={view.ai.log} /> : <Commands view={view} />}
  </section>
}

function Commands({ view }: { view: GameView }) {
  return <>
    {view.commands.length ? <ol className="history-list" reversed>
      {[...view.commands].reverse().map(command => {
        const Icon = directionIcon[command.direction]
        return <li key={command.number}><span className="mono dim">#{String(command.number).padStart(2, '0')}</span>
          <span className="history-direction"><Icon size={15} /> {t(command.direction)}</span><span className="dim">{t('submitted')}</span></li>
      })}
    </ol> : <p className="panel-copy">{t('noCommands')}</p>}
  </>
}

function Reports({ view }: { view: GameView }) {
  return <>
    {view.reports.length ? <div className="history-list">
      {[...view.reports].reverse().map((report, index) => <details key={report.number} open={index === 0 || undefined}>
        <summary>{t('scan')} {String(report.number).padStart(2, '0')} <span className="dim">{t('afterCommand')} {report.afterCommand}</span></summary>
        <p className="report-walls">{Object.entries(report.walls).map(([direction, wall]) =>
          <span key={direction}>{t(direction as Direction)} <b className={wall ? 'wall-text' : 'accent'}>{wall ? t('wall') : t('open')}</b></span>)}</p>
        <ol>
          {report.outcomes.map(outcome => <li key={outcome.number}>
            <span className="mono dim">#{outcome.number}</span><span className="history-direction">{t(outcome.direction)}</span>
            <span className={outcome.success ? 'accent' : 'wall-text'}>{outcome.success ? t('successful') : t('blocked')}</span>
          </li>)}
        </ol>
      </details>)}
    </div> : <p className="panel-copy">{t('noReports')}</p>}
  </>
}
