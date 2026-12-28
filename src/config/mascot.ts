// Şövalyenin duruma göre söylediği cümleler
import type { MascotPose } from '../components/Mascot'
import type { GameResult, GameView } from '../types/game'
import { t } from '../state/language'

export interface MascotLine {
  pose: MascotPose
  text: string
}

export const README_INTRO: MascotLine = { pose: 'think', text: 'Curious what happens behind the walls? It’s all in here.' }

// Yalnızca Kâhin'in günlüğüne bakar, gizli bilgi sızdırmaz
export function aiComment(view: GameView): MascotLine {
  const last = view.ai?.log.at(-1)
  if (!last) return { pose: 'wave', text: t('aiNotStarted') }
  if (last.event === 'false-exit') return { pose: 'surprised', text: t('aiFakeExit') }
  if (last.after === 1) return { pose: 'laugh', text: t('aiOnePosition') }
  if (view.remaining <= view.config.budget * 0.2) return { pose: 'sad', text: t('aiLowMoves') }
  if (last.eliminated > 0) return { pose: 'sly', text: t('aiNarrowing') }
  if (view.cooldown === 0) return { pose: 'surprised', text: t('aiSensorReady') }
  return { pose: 'run', text: t('aiExploring') }
}

// Yalnızca oyuncunun gördüğü bilgilere tepki verir
export function playerComment(view: GameView): MascotLine {
  const { commands, activeReport, cooldown, config, remaining, restarts } = view
  if (activeReport) return { pose: 'think', text: t('mascotScan') }
  if (!commands.length) return { pose: 'wave', text: t('mascotPlayerHidden') }
  // Etkin tarama yokken sensör tamamen boşsa yeniden başlama olmuştur
  if (restarts > 0 && cooldown === config.cooldown) return { pose: 'surprised', text: t('mascotFakeExit') }
  if (remaining <= config.budget * 0.2) return { pose: 'sad', text: t('mascotMovesLow') }
  if (cooldown === 0) return { pose: 'sly', text: t('mascotSensorReady') }
  return { pose: 'run', text: t('mascotKeepGoing') }
}

export function resultComment({ status, mode, reason }: GameResult): MascotLine {
  if (status === 'won') return { pose: 'laugh', text: mode === 'ai' ? t('aiEscapedComment') : t('youEscapedComment') }
  return reason === 'restarts'
    ? { pose: 'surprised', text: t('tooManyFakes') }
    : { pose: 'sad', text: t('outOfSteps') }
}
