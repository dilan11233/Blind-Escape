// Fener Şövalyesi ve konuşma balonu
import hero from '../assets/knight/hero.svg'
import laugh from '../assets/knight/laugh.svg'
import run from '../assets/knight/run.svg'
import sad from '../assets/knight/sad.svg'
import sly from '../assets/knight/sly.svg'
import surprised from '../assets/knight/surprised.svg'
import think from '../assets/knight/think.svg'
import wave from '../assets/knight/wave.svg'
import type { MascotLine } from '../config/mascot'

// Her ruh hali için bir çizim
const poses = { hero, laugh, run, sad, sly, surprised, think, wave }
export type MascotPose = keyof typeof poses

export function Mascot({ line, className = '', motion = 'float' }: {
  line: MascotLine
  className?: string
  motion?: 'float' | 'bounce'
}) {
  return <div className={'mascot ' + className}>
    <img key={line.pose} className={'mascot-' + motion} src={poses[line.pose]} alt="" draggable={false} />
    <p className="mascot-bubble">{line.text}</p>
  </div>
}
