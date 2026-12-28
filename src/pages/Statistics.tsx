// O anki turun istatistikleri
import { ArrowLeft, BarChart3 } from 'lucide-react'
import { AttemptTable, finishedRow } from '../components/Attempts'
import { RunMetrics } from '../components/RunMetrics'
import { ALGORITHMS } from '../config/algorithms'
import { t, useLanguage } from '../state/language'
import type { GameResult } from '../types/game'

// Yalnızca o anki labirentte biten koşuları gösterir
export function Statistics({ runs, goHome }: { runs: readonly GameResult[]; goHome: () => void }) {
  useLanguage()
  const latest = runs.at(-1)
  return <main className="shell contained">
    <button className="text-button back" onClick={goHome}><ArrowLeft size={16} /> {t('home')}</button>
    <div className="page-heading"><span className="eyebrow"><BarChart3 size={16} /> {t('thisRound')}</span><h1>{t('statisticsTitle')}<span>.</span></h1>
      <p>{latest ? [
        latest.mode === 'ai' ? t('ai') : t('player'), latest.algorithm && ALGORITHMS[latest.algorithm].name,
        t(latest.difficulty), latest.status === 'won' ? t('escapedYes') : t('escapedNo'),
      ].filter(Boolean).join(' · ') : t('noRuns')}</p>
    </div>
    {latest && <RunMetrics result={latest} />}
    {latest?.mode === 'ai' && <section className="panel attempts-panel">
      <div className="panel-heading"><h2>{t('attemptsTitle')}</h2></div>
      <AttemptTable rows={runs.map(finishedRow)} falseExits={latest.maze.falseExits.length > 0} />
    </section>}
  </main>
}
