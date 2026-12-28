import type { CSSProperties } from 'react'

// Izgara sütunları ve duvar kalınlığını ayarlayan kare sayısı
export function mazeStyle(size: number) {
  return { gridTemplateColumns: 'repeat(' + size + ', minmax(0, 1fr))', '--cells': size } as CSSProperties
}
