import { Activity, ArrowLeft, ArrowRight, ChevronRight, Cpu, Footprints, Grid2X2, Radar, Skull } from 'lucide-react'
import { DIFFICULTIES } from '../config/difficulty'
import type { DifficultyConfig, GameMode } from '../types/game'

const descriptions = {
  easy: 'A small maze with frequent scans.',
  medium: 'Longer stretches between observations.',
  hard: 'False doors can send you back into the dark.',
  nightmare: 'The largest maze, the rarest scans, and four false exits.',
}

export function Difficulty({ mode, back, start }: {
  mode: GameMode
  back: () => void
  start: (config: DifficultyConfig) => void
}) {
  return (
    <main className="shell contained">
      <button className="text-button back" onClick={back}><ArrowLeft size={16} /> Home</button>
      <div className="page-heading">
        <span className="eyebrow">{mode === 'ai' ? <Cpu size={15} /> : <Footprints size={15} />} {mode === 'ai' ? 'AI MODE' : 'PLAYER MODE'}</span>
        <h1>Choose your difficulty<span>.</span></h1>
        <p>Maze size, scan frequency, and false doors determine how much you can learn before the budget runs out.</p>
      </div>
      <div className="difficulty-grid">
        {Object.values(DIFFICULTIES).map(config => (
          <article className={'difficulty-card panel ' + config.id} key={config.id}>
            <div className="flex items-center justify-between"><Grid2X2 size={24} /><span className="mono dim">{config.size} × {config.size}</span></div>
            <h2>{config.label}</h2><p>{descriptions[config.id]}</p>
            <dl>
              <div><dt><Activity size={15} /> Move budget</dt><dd>{config.budget}</dd></div>
              <div><dt><Radar size={15} /> Scan interval</dt><dd>{config.cooldown} moves</dd></div>
              <div><dt><Skull size={15} /> False exits</dt><dd>{config.falseExits}</dd></div>
              {config.falseExits > 0 && <div><dt><ChevronRight size={15} /> Restart penalty</dt><dd>−{config.penalty}</dd></div>}
            </dl>
            <button className="button secondary" onClick={() => start(config)}>Enter {config.label}<ArrowRight size={16} /></button>
          </article>
        ))}
      </div>
    </main>
  )
}
