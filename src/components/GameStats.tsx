import { Activity, Layers3, Radar, RotateCcw } from 'lucide-react'
import type { GameView } from '../types/game'
import { t, useLanguage } from '../state/language'

export function GameStats({ view }: { view: GameView }) {
  useLanguage()
  const budgetPercent = Math.max(0, Math.min(100, (view.remaining / view.config.budget) * 100))
  const items = [
    { icon: Activity, label: t('moves'), value: view.remaining, warning: view.remaining <= view.config.budget * 0.2, progress: budgetPercent },
    { icon: Layers3, label: t('difficulty'), value: t(view.config.id === 'easy' ? 'easy' : view.config.id === 'medium' ? 'medium' : view.config.id === 'hard' ? 'hard' : 'nightmare') },
    { icon: Radar, label: t('sensorCooldown'), value: view.cooldown === 0 ? t('ready') : view.cooldown + ' ' + t('scanMoves') },
    { icon: RotateCcw, label: t('restartCount'), value: view.restarts + ' / ' + view.config.maxRestarts },
  ]
  return <div className="game-stats">
    {items.map(({ icon: Icon, label, value, warning, progress }) => <div className={'panel game-stat' + (warning ? ' warning' : '')} key={label}>
      <Icon size={19} /><div><span>{label}</span><strong>{value}</strong>{progress !== undefined &&
        <div className="stat-progress" aria-label={Math.round(progress) + '% move budget remaining'}>
          <i style={{ width: progress + '%' }} />
        </div>}</div>
    </div>)}
  </div>
}
