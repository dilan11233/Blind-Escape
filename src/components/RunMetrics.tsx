// Biten koşunun sayıları (sonuç ve istatistik sayfaları)
import { say, t, useLanguage } from '../state/language'
import type { GameResult } from '../types/game'

function formatDuration(duration: number) {
  const seconds = Math.floor(duration)
  const minutes = Math.floor(seconds / 60)
  return minutes ? minutes + say(' dk ', 'm ') + seconds % 60 + say(' sn', 's') : seconds + say(' sn', 's')
}

export function RunMetrics({ result }: { result: GameResult }) {
  const language = useLanguage()
  const items = [
    [t('totalSteps'), result.commands], [t('successfulMoves'), result.successes], [t('wallCollisions'), result.collisions],
    [t('sensorActivations'), result.scans], [t('randomRestarts'), result.restarts], [t('completionTime'), formatDuration(result.durationSeconds)],
    [t('finalScore'), result.score.toLocaleString(language)],
    ...(result.mode === 'player' ? [[t('predictionAccuracy'), (result.accuracy * 100).toFixed(1) + '%']] : []),
  ]
  return <div className="panel result-metrics">{items.map(([label, value]) =>
    <div className="result-metric" key={label}><span>{label}</span><strong>{value}</strong></div>)}</div>
}
