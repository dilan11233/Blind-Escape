import { ArrowLeft, BarChart3 } from 'lucide-react'
import { DIFFICULTIES } from '../config/difficulty'
import { readRuns, summarize } from '../state/statistics'
import type { RunRecord } from '../state/statistics'

const percent = (value: number) => Math.round(value * 100) + '%'

function Breakdown({ title, rows }: { title: string; rows: { label: string; runs: RunRecord[] }[] }) {
  return <section className="panel table-panel">
    <div className="panel-heading"><h2>{title}</h2></div>
    <table><thead><tr><th scope="col">Group</th><th scope="col">Runs</th><th scope="col">Wins</th><th scope="col">Win rate</th><th scope="col">Best</th></tr></thead>
      <tbody>{rows.map(({ label, runs }) => {
        const stats = summarize(runs)
        return <tr key={label}><th scope="row">{label}</th><td>{stats.total}</td><td>{stats.wins}</td><td>{percent(stats.winRate)}</td><td>{stats.best}</td></tr>
      })}</tbody>
    </table>
  </section>
}

export function Statistics({ goHome }: { goHome: () => void }) {
  const runs = readRuns()
  const stats = summarize(runs)
  return <main className="shell contained">
    <button className="text-button back" onClick={goHome}><ArrowLeft size={16} /> Home</button>
    <div className="page-heading"><span className="eyebrow"><BarChart3 size={16} /> RUN HISTORY</span><h1>Statistics<span>.</span></h1>
      <p>{runs.length ? 'Results from completed runs on this browser.' : 'Complete a run to start tracking your performance.'}</p>
    </div>
    <div className="result-metrics statistics-metrics">
      {[
        ['Games played', stats.total], ['Games won', stats.wins], ['Win rate', percent(stats.winRate)],
        ['Best score', stats.best], ['Average commands', stats.average.toFixed(1)],
      ].map(([label, value]) => <div className="panel result-metric" key={label}><span>{label}</span><strong>{value}</strong></div>)}
    </div>
    <div className="statistics-grid">
      <Breakdown title="By difficulty" rows={Object.values(DIFFICULTIES).map(config => ({ label: config.label, runs: runs.filter(run => run.difficulty === config.id) }))} />
      <Breakdown title="Player vs AI" rows={[{ label: 'Player', runs: runs.filter(run => run.mode === 'player') }, { label: 'AI', runs: runs.filter(run => run.mode === 'ai') }]} />
    </div>
  </main>
}
