// Puanlama ve tahmin doğruluğu
import type { Prediction } from '../types/game'

// Doğru kare seçildiyse 1 / seçilen kare sayısı, yoksa 0
export function predictionAccuracy(selected: readonly number[], actual: number, cellCount: number): number {
  const choices = new Set(selected)
  return choices.size > 0 && choices.size < cellCount && choices.has(actual) ? 1 / choices.size : 0
}

export function averageAccuracy(predictions: readonly Prediction[]): number {
  return predictions.length
    ? predictions.reduce((sum, prediction) => sum + prediction.accuracy, 0) / predictions.length
    : 0
}

// Kazanınca zorluk çarpanı × (500 + kalan hamle × 10), ayrıca tahminden en fazla 250
export function finalScore(won: boolean, remaining: number, difficultyIndex: number, accuracy: number): number {
  const escapePoints = won ? (difficultyIndex + 1) * (500 + remaining * 10) : 0
  return escapePoints + Math.round(accuracy * 250)
}
