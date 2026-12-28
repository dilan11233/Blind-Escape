import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Radio } from 'lucide-react'
import type { GameView } from '../types/game'
import { t } from '../state/language'

const icons = { up: ArrowUp, right: ArrowRight, down: ArrowDown, left: ArrowLeft }

// Haritanın altındaki canlı akış: sonraki taramaya kadar her hamle için bir kutu.
// Taramadan hemen sonra önceki hamleler soluk görünür.
export function ActionRail({ view }: { view: GameView }) {
  const { cooldown } = view.config
  const cycleStart = view.reports.at(-1)?.afterCommand ?? 0
  const current = view.commands.filter(command => command.number > cycleStart).slice(-cooldown)
  const commands = current.length ? current : view.commands.slice(-cooldown)
  return <section className="action-rail" aria-label={t('activity')}>
    <div className="action-rail-heading"><span>{t('activity')}</span><b>{current.length} / {cooldown}</b></div>
    <ol className="action-rail-track">
      {Array.from({ length: cooldown }, (_, index) => {
        const command = commands[index]
        if (!command) return <li className="action-chip empty" key={index} aria-hidden="true" />
        const Icon = icons[command.direction]
        return <li className={'action-chip' + (!current.length ? ' past' : index === current.length - 1 ? ' latest' : '')} key={command.number}
          title={t(command.direction)} aria-label={command.number + ': ' + t(command.direction)}>
          <span>{command.number}</span><Icon size={18} />
        </li>
      })}
      <li className={'action-chip scan' + (view.activeReport || view.cooldown === 0 ? ' latest' : '')} title={t('scan')} aria-label={t('scan')}><Radio size={18} /></li>
    </ol>
  </section>
}
