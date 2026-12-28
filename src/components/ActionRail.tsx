import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Radio } from 'lucide-react'
import { motion } from 'framer-motion'
import type { GameView } from '../types/game'
import { t } from '../state/language'

const icons = { up: ArrowUp, right: ArrowRight, down: ArrowDown, left: ArrowLeft }

export function ActionRail({ view }: { view: GameView }) {
  const cycleStart = view.reports.at(-1)?.afterCommand ?? 0
  const commands = view.commands.filter(command => command.number > cycleStart).slice(-view.config.cooldown)
  const latest = commands.at(-1)
  return <section className="action-rail" aria-label={t('activity')}>
    <div className="action-rail-heading"><span>{t('activity')}</span><b>{commands.length} / {view.config.cooldown}</b></div>
    <div className="action-rail-track">
      {commands.length ? commands.map(command => {
        const Icon = icons[command.direction]
        return <motion.div className="action-chip" key={command.number} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
          <span>#{String(command.number).padStart(2, '0')}</span><Icon size={15} /><b>{t(command.direction)}</b>
        </motion.div>
      }) : <span className="action-empty">{t('noActivity')}...</span>}
      {view.activeReport && <motion.div className="action-chip scan" initial={{ opacity: 0, scale: .88 }} animate={{ opacity: 1, scale: 1 }}><Radio size={15} /><b>SCAN</b></motion.div>}
      {latest && <div className="action-live"><span>{t('latest')}</span><b>#{String(latest.number).padStart(2, '0')}</b></div>}
    </div>
  </section>
}
