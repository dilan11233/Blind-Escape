// Algoritmaların ekranda görünen adları ve açıklamaları
import type { AlgorithmId, Localized } from '../types/game'

export const ALGORITHMS: Record<AlgorithmId, { name: string; summary: Localized }> = {
  beam: {
    name: 'Beam Search',
    summary: {
      tr: 'Üç hamle ileri bakar, her seviyede en iyi 6 planı tutar. Bilgi kazancını da puanlar.',
      en: 'Looks three moves ahead and keeps the best 6 plans per level. Also scores information gain.',
    },
  },
  andor: {
    name: 'AND-OR Search',
    summary: {
      tr: 'Her olası sensör sonucu için ayrı dal açar, beklenen maliyeti en düşük hamleyi seçer.',
      en: 'Branches on every possible sensor report and picks the move with the lowest expected cost.',
    },
  },
  astar: {
    name: 'A* Search',
    summary: {
      tr: 'Geçmiş maliyet ile çıkışa kalan mesafe tahminini toplar: f = g + h.',
      en: 'Adds the cost so far to an estimate of the distance left: f = g + h.',
    },
  },
  bfs: {
    name: 'BFS',
    summary: {
      tr: 'Planları kısadan uzuna sırayla dener. En az hamleli planı bulur, çok bellek kullanır.',
      en: 'Tries plans from shortest to longest. Finds the fewest moves but uses a lot of memory.',
    },
  },
  dfs: {
    name: 'DFS',
    summary: {
      tr: 'Bir planı sonuna kadar izler, tıkanınca geri döner. Bulduğu yol uzun olabilir.',
      en: 'Follows one plan to its end and backtracks when stuck. Its route can be long.',
    },
  },
}
