import hero from '../assets/mascot/hero.webp'
import laugh from '../assets/mascot/laugh.webp'
import run from '../assets/mascot/run.webp'
import sad from '../assets/mascot/sad.webp'
import sly from '../assets/mascot/sly.webp'
import surprised from '../assets/mascot/surprised.webp'
import think from '../assets/mascot/think.webp'
import wave from '../assets/mascot/wave.webp'
import type { MascotLine } from '../config/mascot'

// Poses cut from the Puff character sheet. Replace a file to change a pose.
const poses = { hero, laugh, run, sad, sly, surprised, think, wave }
export type MascotPose = keyof typeof poses

export function Mascot({ line, className = '', motion = 'float' }: {
  line: MascotLine
  className?: string
  motion?: 'float' | 'bounce'
}) {
  return <div className={'mascot ' + className}>
    <img key={line.pose} className={'mascot-' + motion} src={poses[line.pose]} alt="Puff, the fuzzy green mascot" draggable={false} />
    <p className="mascot-bubble">{line.text}</p>
  </div>
}
