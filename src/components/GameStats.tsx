import { Activity, Layers3, Radar, RotateCcw } from 'lucide-react'
import type { GameView } from '../types/game'

export function GameStats({ view }: { view: GameView }) {
  const items = [
    { icon: Activity, label: 'Moves remaining', value: view.remaining, warning: view.remaining <= view.config.budget * 0.2 },
    { icon: Layers3, label: 'Difficulty', value: view.config.label },
    { icon: Radar, label: 'Sensor cooldown', value: view.cooldown === 0 ? 'Ready' : view.cooldown + ' moves' },
    { icon: RotateCcw, label: 'Restart count', value: view.restarts + ' / ' + view.config.maxRestarts },
  ]
  return <div className="game-stats">
    {items.map(({ icon: Icon, label, value, warning }) => <div className={'panel game-stat' + (warning ? ' warning' : '')} key={label}>
      <Icon size={19} /><div><span>{label}</span><strong>{value}</strong></div>
    </div>)}
  </div>
}
