import { ArrowLeft, BarChart3 } from 'lucide-react'
import { DIFFICULTIES } from '../config/difficulty'
import { readRuns, summarize } from '../state/statistics'
import type { RunRecord } from '../state/statistics'
import { t, useLanguage } from '../state/language'

const percent = (value: number) => Math.round(value * 100) + '%'

function Breakdown({ title, rows }: { title: string; rows: { label: string; runs: RunRecord[] }[] }) {
  useLanguage()
  return <section className="panel table-panel">
    <div className="panel-heading"><h2>{title}</h2></div>
    <table><thead><tr><th scope="col">{t('group')}</th><th scope="col">{t('runs')}</th><th scope="col">{t('wins')}</th><th scope="col">{t('winRate')}</th><th scope="col">{t('best')}</th></tr></thead>
      <tbody>{rows.map(({ label, runs }) => {
        const stats = summarize(runs)
        return <tr key={label}><th scope="row">{label}</th><td>{stats.total}</td><td>{stats.wins}</td><td>{percent(stats.winRate)}</td><td>{stats.best}</td></tr>
      })}</tbody>
    </table>
  </section>
}

export function Statistics({ goHome }: { goHome: () => void }) {
  useLanguage()
  const runs = readRuns()
  const stats = summarize(runs)
  return <main className="shell contained">
    <button className="text-button back" onClick={goHome}><ArrowLeft size={16} /> {t('home')}</button>
    <div className="page-heading"><span className="eyebrow"><BarChart3 size={16} /> {t('runHistory')}</span><h1>{t('statisticsTitle')}<span>.</span></h1>
      <p>{runs.length ? t('completedRuns') : t('noRuns')}</p>
    </div>
    <div className="result-metrics statistics-metrics">
      {[
        [t('gamesPlayed'), stats.total], [t('gamesWon'), stats.wins], [t('winRate'), percent(stats.winRate)],
        [t('bestScore'), stats.best], [t('averageCommands'), stats.average.toFixed(1)],
      ].map(([label, value]) => <div className="panel result-metric" key={label}><span>{label}</span><strong>{value}</strong></div>)}
    </div>
    <div className="statistics-grid">
      <Breakdown title={t('byDifficulty')} rows={Object.values(DIFFICULTIES).map(config => ({ label: config.label, runs: runs.filter(run => run.difficulty === config.id) }))} />
      <Breakdown title={t('playerVsAI')} rows={[{ label: t('player'), runs: runs.filter(run => run.mode === 'player') }, { label: t('ai'), runs: runs.filter(run => run.mode === 'ai') }]} />
    </div>
  </main>
}
