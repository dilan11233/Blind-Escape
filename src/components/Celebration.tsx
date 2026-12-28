// Gerçek çıkış bulununca oynayan kutlamalar
import hero from '../assets/knight/hero.svg'
import laugh from '../assets/knight/laugh.svg'
import run from '../assets/knight/run.svg'
import wave from '../assets/knight/wave.svg'
import { say } from '../state/language'
import { OpeningDoor } from './Door'
import type { ParticleKind } from './Particles'

// Her kaçışta sıradaki kutlama oynar
export const CELEBRATIONS: readonly { move: string; pose: string; particles: ParticleKind }[] = [
  { move: 'hop', pose: laugh, particles: 'confetti' },
  { move: 'flip', pose: run, particles: 'fireworks' },
  { move: 'dance', pose: hero, particles: 'stars' },
  { move: 'emerge', pose: wave, particles: 'fireflies' },
]

export interface Party {
  cell: number
  style: number
}

// Koşu kazanılınca gerçek çıkışın karesinde görünür
export function DoorCelebration({ style }: { style: number }) {
  const { move, pose } = CELEBRATIONS[style % CELEBRATIONS.length]
  return <span className={'door-party party-' + move}>
    <span className="party-glow" />
    <OpeningDoor />
    <span className="party-shadow" />
    <img className="party-puff" src={pose} alt="" draggable={false} />
    <b role="status">{say('Kaçtı!', 'Escaped!')}</b>
  </span>
}
