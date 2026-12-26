import { ArrowLeft, ArrowRight, Cpu, Footprints, Grid2X2, Radar, TriangleAlert } from 'lucide-react'
import { Mascot } from '../components/Mascot'
import { HELP } from '../config/mascot'
import type { GameMode } from '../types/game'

const guide = [
  { icon: Footprints, title: 'Submit movement commands', text: 'Use the direction buttons, arrow keys, or WASD. Each command costs one move, whether the path was open or blocked. The command history only records what you submitted.' },
  { icon: Radar, title: 'Activate the sensor', text: 'Every command charges the sensor, even collisions. A scan shows nearby walls and the outcomes of commands since the previous scan. The radar clears after your next move, and reports stay in the log.' },
  { icon: Grid2X2, title: 'Predict your location', text: 'Compare the sensor report with the maze and select every cell that fits. Your selection is recorded for each scan before the next move. One correct cell earns full credit. Extra cells reduce credit, and selecting every cell earns zero.' },
  { icon: TriangleAlert, title: 'Watch for false doors', text: 'Every door uses the same marker. On Hard and Nightmare, a false door sends you to a hidden cell in the same maze. You lose moves and clear your predictions and sensor charge. Exceeding the restart limit ends the run.' },
  { icon: Cpu, title: 'Observe the AI', text: 'Start the agent or step through its decisions. The grid highlights where it thinks it could be, and each action comes with its reason. Its true position and the real exit are revealed when the run ends.' },
]

export function Help({ back, play }: { back: () => void; play: (mode: GameMode) => void }) {
  return <main className="shell contained help-page">
    <button className="text-button back" onClick={back}><ArrowLeft size={16} /> Home</button>
    <div className="page-heading"><h1>How to play<span>.</span></h1><p>Find the real exit before you run out of moves.</p></div>
    <Mascot className="mascot-row" line={HELP} />
    <div className="flex flex-col gap-3">{guide.map(({ icon: Icon, title, text }) => <article className="panel feature-card" key={title}>
      <span className="feature-icon"><Icon size={20} /></span><div><h2>{title}</h2><p>{text}</p></div>
    </article>)}</div>
    <div className="page-actions"><button className="button primary" onClick={() => play('player')}>Play Game <ArrowRight size={17} /></button></div>
  </main>
}
