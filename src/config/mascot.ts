import type { MascotPose } from '../components/Mascot'
import type { GameResult, GameView } from '../types/game'

export interface MascotLine {
  pose: MascotPose
  text: string
}

export const WELCOME: MascotLine = { pose: 'hero', text: 'Ready to find your way out?' }
export const HELP: MascotLine = { pose: 'wave', text: 'Hi, I’m Puff! Your position is hidden, but your choices matter. Here’s how it works.' }
export const README_INTRO: MascotLine = { pose: 'think', text: 'Curious what happens behind the walls? It’s all in here.' }

/** Uses only the agent's own log, so a comment cannot reveal hidden state. */
export function aiComment(view: GameView): MascotLine {
  const last = view.ai?.log.at(-1)
  if (!last) return { pose: 'wave', text: 'The AI doesn’t know where it is either. Press Start to watch it think!' }
  if (last.event === 'false-exit') return { pose: 'surprised', text: 'A fake exit! Time to try again.' }
  if (last.after === 1) return { pose: 'laugh', text: 'Just one possible position left. The AI knows where it is!' }
  if (view.remaining <= view.config.budget * 0.2) return { pose: 'sad', text: 'Moves are running low…' }
  if (last.eliminated > 0) return { pose: 'sly', text: 'The AI is narrowing down its possible positions.' }
  if (view.cooldown === 0) return { pose: 'surprised', text: 'The sensor is ready. A scan comes next!' }
  return { pose: 'run', text: 'Still exploring. Each move charges the sensor.' }
}

/** Reacts only to what the player can already see, never to hidden results. */
export function playerComment(view: GameView): MascotLine {
  const { commands, activeReport, cooldown, config, remaining, restarts } = view
  if (activeReport) return { pose: 'think', text: 'Which cells match those walls? Mark them on the map.' }
  if (!commands.length) return { pose: 'wave', text: 'Your position is hidden, but your choices matter!' }
  // Only a restart leaves a fully drained sensor without a live scan.
  if (restarts > 0 && cooldown === config.cooldown) return { pose: 'surprised', text: 'A fake exit! Time to try again.' }
  if (remaining <= config.budget * 0.2) return { pose: 'sad', text: 'Moves are running low. Make them count!' }
  if (cooldown === 0) return { pose: 'sly', text: 'The sensor is ready. Scan to see what’s around you!' }
  return { pose: 'run', text: 'Keep going! Every move charges the sensor.' }
}

export function resultComment({ status, mode, reason }: GameResult): MascotLine {
  if (status === 'won') return { pose: 'laugh', text: mode === 'ai' ? 'The AI found the real exit!' : 'You found the real exit!' }
  return reason === 'restarts'
    ? { pose: 'surprised', text: 'One fake exit too many! Time to try again.' }
    : { pose: 'sad', text: 'Out of steps! Let’s try another strategy.' }
}
