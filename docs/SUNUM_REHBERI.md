# Sunum rehberi: ne nerede?

Hoca bir şey sorduğunda önce aşağıdaki tablodan dosyayı bulun. VS Code'da `Ctrl+P` ile dosya adını, dosyanın içinde `Ctrl+F` ile fonksiyon adını aratın.

## Soru → dosya

| Soru | Dosya | Fonksiyon |
| --- | --- | --- |
| Labirenti nasıl üretiyorsunuz? | `src/algorithms/mazeGenerator.ts` | `generateMaze` |
| Labirentin geçerli olduğunu nasıl biliyorsunuz? | `src/algorithms/mazeGenerator.ts` | `validateMaze` |
| İnanç durumu (belief state) nerede? | `src/algorithms/beliefState.ts` | `BeliefState` |
| Hareketten sonra inanç nasıl güncelleniyor? | `src/algorithms/beliefState.ts` | `submit`, `#advance` |
| Taramadan sonra adaylar nasıl eleniyor (CSP)? | `src/algorithms/beliefState.ts` | `observe` |
| Beam Search nerede? | `src/algorithms/beamSearch.ts` | `choose` |
| Beam Search planları neye göre puanlıyor? | `src/algorithms/beamSearch.ts` | `choose` içindeki `reward` |
| AND-OR Search nerede? | `src/algorithms/andOrSearch.ts` | `#or`, `#and` |
| BFS ve A* nerede? | `src/algorithms/classicSearch.ts` | `bestFirst` |
| DFS nerede? | `src/algorithms/classicSearch.ts` | `depthFirst` |
| A* sezgiseli (h) ne? | `src/algorithms/planner.ts` | `farthest` |
| Durum, eylem, hedef ve maliyet nerede tanımlı? | `src/algorithms/planner.ts` | `BeliefProblem` |
| Sahte kapıya girince ne oluyor? | `src/engine/gameEngine.ts` | `#fall` |
| Rastgele yeniden başlama nerede? | `src/algorithms/randomRestart.ts` | `randomRestart` |
| Sensör ne bildiriyor? | `src/engine/sensor.ts` | `sensorReport` |
| Puan nasıl hesaplanıyor? | `src/engine/scoring.ts` | `finalScore`, `predictionAccuracy` |
| Kâhin bir adımı nasıl atıyor? | `src/engine/gameEngine.ts` | `stepAI` |
| Zorluk değerleri nerede? | `src/config/difficulty.ts` | `DIFFICULTIES` |
| Algoritma seçimi nerede? | `src/components/AIPanel.tsx`, `src/algorithms/registry.ts` | `createPlanner` |
| Algoritmaları nerede karşılaştırıyorsunuz? | `src/components/Attempts.tsx` | `AttemptComparison` |
| Kâhin hile yapmıyor mu? | `src/engine/gameEngine.ts`, `src/tests/game.test.ts` | `view`, "makes the same decision for different hidden starts" testi |

## Bir Kâhin adımında ne olur?

1. `useGame.ts` zamanlayıcısı ya da "Sonraki Adım" düğmesi `stepAI` fonksiyonunu çağırır.
2. `stepAI`, inanç durumunun özetini seçili algoritmanın `choose` fonksiyonuna verir.
3. Algoritma bir yön ya da "tarama yap" döndürür. Sensör doluysa her algoritma tarama yapar.
4. Motor hamleyi uygular (`#move`) ya da rapor üretir (`#scan`).
5. İnanç durumu güncellenir, `#record` adımı günlüğe yazar.
6. Ekran `view()` ile yenilenir.

## Algoritmalar kısaca

Hepsi aynı inanç durumunu alır, yalnızca arama yöntemi farklıdır.

| Algoritma | Nasıl seçer? | Dikkat edilecek nokta |
| --- | --- | --- |
| Beam Search | En fazla 3 hamle ileri bakar, her seviyede en iyi 6 planı tutar | Hızlıdır ama en iyiyi garanti etmez |
| AND-OR Search | Hamlede en ucuz yönü seçer, taramada her sonuca ayrı dal açar | 4 hamle derinliğe bakar |
| A* | `f = g + h`, h en uzaktaki adayın çıkışa mesafesi | h kabul edilebilir. Arama tamamlanırsa en düşük maliyetli planı bulur |
| BFS | Kısa planlardan başlar | Arama tamamlanırsa en az hamleli planı bulur, çok bellek kullanır |
| DFS | Bir planı sonuna kadar izler | Bulduğu plan uzun olabilir |

BFS, DFS ve A* bir plan için en fazla 1.500 düğüm açar (`NODE_LIMIT`). Sınıra takılırsa en umut verici kısmi planı izler.

## Gelebilecek sorular

**Neden haritada doğrudan en kısa yolu aramıyorsunuz?**
Labirent bir ağaç, iki kare arasında tek yol var. Konum bilinseydi her algoritma aynı yolu bulurdu. Zorluk konumun bilinmemesi, bu yüzden olası kareler kümesi üzerinde arama yapılıyor.

**Hedef durum ne?**
Boş küme. Bir aday olası çıkışa ulaşınca kümeden çıkar, küme boşalınca plan bütün adaylar için çalışmış olur.

**Kâhin neyi biliyor, neyi bilmiyor?**
Labirenti ve kapıların yerini biliyor. Kendi konumunu, hangi kapının gerçek olduğunu ve hamlesinin duvara çarpıp çarpmadığını bilmiyor. Hamle sonuçlarını ancak taramada öğreniyor.

**Hill climbing ile Random Restart aynı şey mi?**
Buradaki yeniden başlama bir oyun kuralı: sahte kapıya giren rastgele güvenli bir kareye taşınıyor. Tepe tırmanma araması yapılmıyor.

**Kâhin neden bazen kaybediyor?**
İleri bakış sınırlı ve sahte kapılar gerçeğiyle aynı görünüyor. Kapı ayırt edilemiyorsa risk almak zorunda kalıyor.

## Sunumdan önce

```sh
npm ci
npm test
npm run dev
```

Karşılaştırma göstermek için: Kâhin Modu → Kolay → 4x hız. Koşu bitince sonuç ekranındaki kapı kartlarından başka bir algoritma seçin, aynı labirentte oynar.
