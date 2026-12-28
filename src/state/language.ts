// Türkçe/İngilizce metinler ve dil seçimi
import { useSyncExternalStore } from 'react'

type Language = 'tr' | 'en'
const STORAGE_KEY = 'blind-escape.language.v1'
const listeners = new Set<() => void>()

const dictionaries = {
  tr: {
    algorithm: 'Algoritma', switchAlgorithm: 'Algoritma (değiştirince aynı labirent baştan başlar)',
    newMaze: 'Yeni Labirent', outcome: 'Sonuç', inProgress: 'Devam ediyor', escapedYes: 'Kaçtı', escapedNo: 'Kaçamadı',
    expandedNodes: 'Genişletilen düğüm', peakMemory: 'En fazla bekleyen düğüm',
    attemptsTitle: 'Bu labirentteki denemeleriniz', fewestMoves: 'En az hamleyle kaçan.',
    metricsNote: 'Genişletilen düğüm, algoritmanın ne kadar arama yaptığını; bekleyen düğüm ise ne kadar bellek kullandığını gösterir.',
    wall: 'duvar', open: 'açık', openPassage: 'Açık geçit', afterCommand: 'Komut sonrası:',
    aiSubtitle: 'Yapay zeka Kâhin, sizinle aynı haritayı ve sensörü kullanır. Konumunu nasıl bulduğunu izleyin.',
    howToPlay: 'Nasıl Oynanır', statistics: 'İstatistikler',
    projectReadme: 'Proje README’si',
    playerMode: 'OYUNCU MODU', aiMode: 'KÂHİN MODU',
    locate: 'Konumlan', locateReady: 'Tarama alındı', locateTodo: 'Sensörü kullan',
    deduce: 'Tahmin Et', deduceReady: 'konum işaretli', deduceTodo: 'Konumları işaretle',
    escape: 'Kaçış', escapeRisk: 'Sahte kapılardan kaçın', escapeTodo: 'Çıkışa ulaş',
    mission: 'Görev hedefi', moves: 'Kalan hamle', difficulty: 'Zorluk',
    sensorCooldown: 'Sensör bekleme', restartCount: 'Yeniden başlama',
    restart: 'Oyunu Yenile', inTheDark: 'Karanlıkta', findExit: 'Gerçek çıkışı bul. Her komut bir hamle harcar.',
    aiTitle: 'İnanç durumu araması',
    mazeMap: 'Labirent haritası',
    movement: 'Hareket', useKeys: 'Ok tuşlarını veya WASD kullan.',
    hintDepleted: 'Analiz enerjisi bitti', sensor: 'Sensör', ready: 'HAZIR', recharging: 'YÜKLENİYOR',
    live: 'TARAMA CANLI', scanAvailable: 'Komşu duvar taraması hazır',
    noCommands: 'Komutlar burada görünecek.',
    noReports: 'Geçmiş hareket sonuçlarını görmek için sensörü çalıştır.',
    submitted: 'Gönderildi', blocked: 'Engellendi', successful: 'Başarılı',
    up: 'Yukarı', down: 'Aşağı', left: 'Sol', right: 'Sağ',
    scanRequired: 'Tarama gerekli. Hareketler kilitlendi.',
    activity: 'Canlı aksiyon akışı',
    mascotKeepGoing: 'Devam et! Her hamle sensörü şarj ediyor.',
    savedNextMove: 'Seçiminiz bir sonraki hamlede bu tarama için kaydedilir.', scanPredictions: 'Tarama tahminleri', cells: 'kare', scan: 'Tarama',
    predictionTrace: 'Son tarama izi',
    home: 'Ana Sayfa', uncertaintyMaze: 'BELİRSİZLİK LABİRENTİ',
    positionUnknown: 'KONUM BİLİNMİYOR', survivalProtocol: 'Hayatta kalma protokolü',
    playGame: 'Oyunu Oyna', whereAmI: 'Neredeyim?',
    heroDescription: 'Labirent görünür, ancak konumunuz bir sır. Gerçek çıkışı bulmak için sınırlı tarama ve biraz çıkarım kullanın.',
    featureNavigateTitle: 'Bilinmeyen kareden ilerleyin', featureNavigateText: 'Görünür labirenti takip edin. Yolun açık mı engelli mi olduğunu yalnızca taramayla öğrenin.',
    featureSignalTitle: 'Sinyali okuyun', featureSignalText: 'Komşu duvarları tarayın ve önceki taramadan bu yana ne olduğunu inceleyin.',
    featurePossibilityTitle: 'Olasılıkları daraltın', featurePossibilityText: 'Bulunduğunuzu düşündüğünüz kareleri işaretleyin veya Kâhin’in inanç durumunu izleyin.',
    chooseDifficulty: 'Zorluk seçin', difficultyDescription: 'Labirent boyutu, tarama sıklığı ve sahte kapılar bütçe bitmeden ne kadar öğrenebileceğinizi belirler.',
    moveBudget: 'Hamle bütçesi', scanInterval: 'Tarama aralığı', falseExits: 'Sahte çıkış', restartPenalty: 'Yeniden başlama cezası',
    enter: 'Başla', easy: 'Kolay', medium: 'Orta', hard: 'Zor', nightmare: 'Kabus',
    easyDescription: 'Sık taramalı küçük labirent.', mediumDescription: 'Gözlemler arasında daha uzun yollar.', hardDescription: 'Sahte kapılar sizi karanlığa geri gönderebilir.', nightmareDescription: 'En büyük labirent, en nadir tarama ve dört sahte çıkış.',
    helpTitle: 'Nasıl oynanır', helpDescription: 'Hamleleriniz bitmeden gerçek çıkışı bulun.',
    submitCommands: 'Hareket komutları gönderin', submitCommandsText: 'Yön tuşları, oklar veya WASD kullanın. Açık yol veya duvar fark etmeksizin her komut bir hamle harcar.',
    activateSensor: 'Sensörü çalıştırın', activateSensorText: 'Tüm komutlar sensörü şarj eder. Tarama komşu duvarları ve önceki taramadan bu yana tüm hareket sonuçlarını gösterir.',
    predictLocation: 'Konumunu tahmin et', predictLocationText: 'Tarama raporunu labirentle karşılaştırıp uyumlu tüm kareleri işaretleyin. Doğru kare puan kazandırır; fazladan seçim puanı düşürür.',
    falseDoors: 'Sahte kapılara dikkat', falseDoorsText: 'Tüm kapılar aynı görünür. Zor ve Kabus modlarda sahte kapıya denk gelmek aynı labirentte yeni bir noktaya gönderir.',
    observeAI: 'Kâhin’i izle', observeAIText: 'Kâhin’i başlatın veya adım adım izleyin. Harita olası konumları, karar paneli ise nedenini gösterir.',
    statisticsTitle: 'İstatistikler',
    thisRound: 'BU TUR', noRuns: 'Bu turda henüz tamamlanan oyun yok. Bir oyun bitirdiğinizde sonuçları burada görünür.',
    player: 'Oyuncu', ai: 'Kâhin',
    mazeReveal: 'Labirent açılımı', fullRun: 'Tüm koşu', view: 'Görünüm',
    finalLocation: 'Son konum', actualLocation: 'Gerçek konum', accuracy: 'isabet',
    mazeTrace: 'Çizgi gerçek yolu gösterir. Kesikli çizgiler yeniden başlatmaları gösterir.',
    start: 'Başlangıç', exit: 'Çıkış', falseExit: 'Sahte çıkış', visited: 'Geçilen', path: 'Yol',
    predicted: 'Tahmin', finalPosition: 'Son konum', totalSteps: 'Toplam adım', successfulMoves: 'Başarılı hamle',
    wallCollisions: 'Duvara çarpma', sensorActivations: 'Sensör kullanımı', randomRestarts: 'Yeniden başlama',
    completionTime: 'Tamamlanma süresi', finalScore: 'Final puanı', predictionAccuracy: 'Tahmin isabeti',
    victory: 'ZAFER', defeat: 'YENİLGİ', aiEscaped: 'Kâhin kaçtı', youEscaped: 'Kaçtınız',
    lostInDark: 'Karanlıkta kayboldu', victoryText: 'Gerçek çıkış açık. Aşağıdaki rotayı inceleyin.',
    defeatRestartText: 'Bir sahte çıkış sizi yeniden başlama sınırına taşıdı.', defeatBudgetText: 'Hamle bütçeniz tükendi.',
    movementReplay: 'Hamle tekrarları', commands: 'komut', moved: 'İlerledi', blockedShort: 'Engellendi',
    falseExitReplay: 'Sahte çıkış', runTerminated: 'Koşu sona erdi', restartedAt: 'Yeni konum',
    playAgain: 'Tekrar oyna', viewStatistics: 'İstatistikleri gör',
    possibleLabel: 'Olası', likelyLabel: 'Muhtemel', excludedLabel: 'Elendi',
    clearAll: 'Tümünü temizle', savePrediction: 'Taramayı kaydet', predictionSaved: 'Tahmin kaydedildi',
    sensorLiveTip: 'Sensör canlı. Bu taramayla eşleşen kareleri işaretleyip tahmininizi kaydedin.',
    sensorIdleTip: 'Konumunuz gizli. Hareket etmeden önce sensörü çalıştırıp duvar örüntülerini karşılaştırın.',
    autoAnalyze: 'Olası konumları analiz et',
    selected: 'seçili', likelyPositions: 'muhtemel konum belirlendi', door: 'Kapı', scanMoves: 'komut',
    mascotHelp: 'Merhaba, ben Fener Şövalyesi! Konumun gizli ama seçimlerin önemli. Nasıl oynayacağını öğrenelim.',
    mascotPlayerHidden: 'Konumun gizli ama seçimlerin önemli!', mascotSensorReady: 'Sensör hazır. Etrafını görmek için tara!', mascotMovesLow: 'Hamlelerin azalıyor. Akıllıca kullan!',
    mascotFakeExit: 'Sahte çıkış! Tekrar dene.', mascotScan: 'Hangi kareler bu duvarlarla eşleşiyor? Haritada işaretle.',
    autonomousAgent: 'Kâhin', running: 'ÇALIŞIYOR', paused: 'DURAKLATILDI', notStarted: 'BAŞLAMADI',
    pause: 'Duraklat', resume: 'Devam Et', aiStart: 'Başlat', nextStep: 'Sonraki Adım',
    speed: 'Hız', noActions: 'Henüz işlem yok', noActionsText: 'Başlat’a basın veya tek adım ilerleyin.',
    possiblePositions: 'Olası konum', candidateHistories: 'Aday geçmişler', eliminatedByScans: 'Taramada elenen',
    aiNotStarted: 'Kâhin de nerede olduğunu bilmiyor. Düşünmesini izlemek için Başlat’a bas!',
    aiOnePosition: 'Yalnızca bir olası konum kaldı. Kâhin yerini çözüyor!',
    aiNarrowing: 'Kâhin olası konumları daraltıyor.',
    aiExploring: 'Araştırmaya devam. Her hamle sensörü şarj ediyor.',
    aiLowMoves: 'Hamleler azalıyor…',
    aiFakeExit: 'Sahte çıkış! Tekrar dene.',
    aiSensorReady: 'Sensör hazır. Sıradaki işlem tarama!',
    aiEscapedComment: 'Kâhin gerçek çıkışı buldu!', youEscapedComment: 'Gerçek çıkışı sen buldun!',
    tooManyFakes: 'Bir sahte çıkış fazlaydı! Tekrar dene.', outOfSteps: 'Hamleler tükendi! Başka bir strateji deneyelim.',
    technicalProtocol: 'Teknik operasyon protokolü', sensorProtocol: 'Sensör ve gözlem', sensorProtocolText: 'Tarama komşu duvarları ve taramadan bu yana hareket sonuçlarını bildirir. Raporlar koşu boyunca korunur.',
    predictionProtocol: 'Tahmin ve puanlama', predictionProtocolText: 'Seçimler tarama başına ayrı kaydedilir. Doğru kare içeren dar seçimler puan verir; fazla seçim puanı düşürür.',
    aiProtocol: 'Kâhin ve çözüm', aiProtocolText: 'Kâhin aynı kamu haritasını kullanır, olası konumları inanç durumu olarak günceller ve gerçek sonuçlar yalnızca sonunda açılır.',
  },
  en: {
    algorithm: 'Algorithm', switchAlgorithm: 'Algorithm (switching restarts the same maze)',
    newMaze: 'New Maze', outcome: 'Outcome', inProgress: 'In progress', escapedYes: 'Escaped', escapedNo: 'Did not escape',
    expandedNodes: 'Expanded nodes', peakMemory: 'Peak waiting nodes',
    attemptsTitle: 'Your runs on this maze', fewestMoves: 'Fewest moves to escape.',
    metricsNote: 'Expanded nodes show how much an algorithm searched. Waiting nodes show how much memory it used.',
    wall: 'wall', open: 'open', openPassage: 'Open passage', afterCommand: 'After command',
    aiSubtitle: 'The Oracle is an AI with the same map and sensor you get. Watch it work out where it might be.',
    howToPlay: 'How to Play', statistics: 'Statistics',
    projectReadme: 'Project README',
    playerMode: 'PLAYER MODE', aiMode: 'ORACLE MODE',
    locate: 'Locate', locateReady: 'Scan received', locateTodo: 'Use the sensor',
    deduce: 'Deduce', deduceReady: 'positions marked', deduceTodo: 'Mark candidates',
    escape: 'Escape', escapeRisk: 'Avoid false doors', escapeTodo: 'Reach the exit',
    mission: 'Mission objective', moves: 'Moves remaining', difficulty: 'Difficulty',
    sensorCooldown: 'Sensor cooldown', restartCount: 'Restart count',
    restart: 'Restart Game', inTheDark: 'In the dark', findExit: 'Find the real exit. Every command costs one move.',
    aiTitle: 'Belief state search',
    mazeMap: 'Maze map',
    movement: 'Movement', useKeys: 'Use arrow keys or WASD.',
    hintDepleted: 'Hint energy depleted', sensor: 'Sensor', ready: 'READY', recharging: 'RECHARGING',
    live: 'SCAN LIVE', scanAvailable: 'Adjacent wall scan available',
    noCommands: 'Commands will appear here as you submit them.',
    noReports: 'Activate the sensor to review past movement outcomes.',
    submitted: 'Submitted', blocked: 'Blocked', successful: 'Successful',
    up: 'Up', down: 'Down', left: 'Left', right: 'Right',
    scanRequired: 'Scan required. Movement is locked.',
    activity: 'Live action feed',
    mascotKeepGoing: 'Keep going! Every move charges the sensor.',
    savedNextMove: 'Your latest selection is saved for this scan when you submit your next move.', scanPredictions: 'Scan predictions', cells: 'cells', scan: 'Scan',
    predictionTrace: 'Last scan trace',
    home: 'Home', uncertaintyMaze: 'A MAZE OF UNCERTAINTY',
    positionUnknown: 'POSITION UNKNOWN', survivalProtocol: 'Survival protocol',
    playGame: 'Play Game', whereAmI: 'Where Am I?',
    heroDescription: 'The maze is visible, but your location is a mystery. Use limited scans and a little deduction to find the real exit.',
    featureNavigateTitle: 'Navigate from an unknown cell', featureNavigateText: 'Follow the visible maze. Whether you hit a wall stays hidden until you scan.',
    featureSignalTitle: 'Read the signal', featureSignalText: 'Scan for adjacent walls and review what happened since your previous scan.',
    featurePossibilityTitle: 'Narrow the possibilities', featurePossibilityText: 'Mark the cells you think you occupy, or watch the Oracle search its own belief state.',
    chooseDifficulty: 'Choose your difficulty', difficultyDescription: 'Maze size, scan frequency, and false doors determine how much you can learn before the budget runs out.',
    moveBudget: 'Move budget', scanInterval: 'Scan interval', falseExits: 'False exits', restartPenalty: 'Restart penalty',
    enter: 'Enter', easy: 'Easy', medium: 'Medium', hard: 'Hard', nightmare: 'Nightmare',
    easyDescription: 'A small maze with frequent scans.', mediumDescription: 'Longer stretches between observations.', hardDescription: 'False doors can send you back into the dark.', nightmareDescription: 'The largest maze, the rarest scans, and four false exits.',
    helpTitle: 'How to play', helpDescription: 'Find the real exit before you run out of moves.',
    submitCommands: 'Submit movement commands', submitCommandsText: 'Use the direction buttons, arrow keys, or WASD. Each command costs one move, whether open or blocked.',
    activateSensor: 'Activate the sensor', activateSensorText: 'Every command charges the sensor. A scan shows nearby walls and the outcomes of commands since the previous scan.',
    predictLocation: 'Predict your location', predictLocationText: 'Compare the sensor report with the maze and select every matching cell. Extra selections reduce credit.',
    falseDoors: 'Watch for false doors', falseDoorsText: 'Every door looks identical. On Hard and Nightmare, false doors relocate you within the same maze.',
    observeAI: 'Observe the Oracle', observeAIText: 'Start the Oracle or step through its decisions. The grid shows belief state and each action explains its reason.',
    statisticsTitle: 'Statistics',
    thisRound: 'THIS ROUND', noRuns: 'No finished game in this round yet. Results appear here once you complete one.',
    player: 'Player', ai: 'Oracle',
    mazeReveal: 'Maze reveal', fullRun: 'Full run', view: 'View',
    finalLocation: 'Final location', actualLocation: 'Actual location', accuracy: 'accuracy',
    mazeTrace: 'The line traces the actual path. Dashed segments are restarts.',
    start: 'Start', exit: 'Exit', falseExit: 'False exit', visited: 'Visited', path: 'Path',
    predicted: 'Predicted', finalPosition: 'Final position', totalSteps: 'Total steps', successfulMoves: 'Successful moves',
    wallCollisions: 'Wall collisions', sensorActivations: 'Sensor activations', randomRestarts: 'Random restarts',
    completionTime: 'Completion time', finalScore: 'Final score', predictionAccuracy: 'Prediction accuracy',
    victory: 'VICTORY', defeat: 'DEFEAT', aiEscaped: 'The Oracle escaped', youEscaped: 'You escaped',
    lostInDark: 'Lost in the dark', victoryText: 'The real exit is open. Review the route through the maze below.',
    defeatRestartText: 'A false exit put you over the restart limit.', defeatBudgetText: 'The movement budget ran out.',
    movementReplay: 'Movement replay', commands: 'commands', moved: 'Moved', blockedShort: 'Blocked',
    falseExitReplay: 'False exit', runTerminated: 'Run terminated', restartedAt: 'Restarted at',
    playAgain: 'Play again', viewStatistics: 'View statistics',
    possibleLabel: 'Possible', likelyLabel: 'Likely', excludedLabel: 'Excluded',
    clearAll: 'Clear all', savePrediction: 'Save scan prediction', predictionSaved: 'Prediction saved',
    sensorLiveTip: 'Sensor live. Mark every square that matches this scan, then save your prediction.',
    sensorIdleTip: 'Your exact location is hidden. Activate the sensor and compare wall patterns before moving.',
    autoAnalyze: 'Analyze possible positions',
    selected: 'selected', likelyPositions: 'likely positions isolated', door: 'Door', scanMoves: 'moves',
    mascotHelp: 'Hi, I’m the Lantern Knight! Your position is hidden, but your choices matter. Here’s how it works.',
    mascotPlayerHidden: 'Your position is hidden, but your choices matter!', mascotSensorReady: 'The sensor is ready. Scan to see what’s around you!',
    mascotMovesLow: 'Moves are running low. Make them count!', mascotFakeExit: 'A fake exit! Time to try again.',
    mascotScan: 'Which cells match those walls? Mark them on the map.',
    aiNotStarted: 'The Oracle doesn’t know where it is either. Press Start to watch it think!',
    aiOnePosition: 'Just one possible position left. The Oracle knows where it is!',
    aiNarrowing: 'The Oracle is narrowing down its possible positions.',
    aiExploring: 'Still exploring. Each move charges the sensor.',
    aiLowMoves: 'Moves are running low…',
    aiFakeExit: 'A fake exit! Time to try again.',
    aiSensorReady: 'The sensor is ready. A scan comes next!',
    aiEscapedComment: 'The Oracle found the real exit!', youEscapedComment: 'You found the real exit!',
    tooManyFakes: 'One fake exit too many! Time to try again.', outOfSteps: 'Out of steps! Let’s try another strategy.',
    technicalProtocol: 'Technical operation protocol', sensorProtocol: 'Sensor and observation', sensorProtocolText: 'A scan reports adjacent walls and movement outcomes since the previous scan. Reports remain available through the run.',
    predictionProtocol: 'Prediction and scoring', predictionProtocolText: 'Selections are stored separately per scan. Narrow selections containing the true cell earn credit; broad selections lose value.',
    aiProtocol: 'The Oracle and resolution', aiProtocolText: 'The Oracle uses the same public map, updates possible locations as belief state, and reveals hidden truth only when the run ends.',
    autonomousAgent: 'The Oracle', running: 'RUNNING', paused: 'PAUSED', notStarted: 'NOT STARTED',
    pause: 'Pause', resume: 'Resume', aiStart: 'Start', nextStep: 'Next Step',
    speed: 'Speed', noActions: 'No actions yet', noActionsText: 'Press Start, or use Next Step to go one action at a time.',
    possiblePositions: 'Possible positions', candidateHistories: 'Candidate histories', eliminatedByScans: 'Eliminated by scans',
  },
} as const

function savedLanguage(): Language | null {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    return saved === 'tr' || saved === 'en' ? saved : null
  } catch {
    return null
  }
}

function currentLanguage(): Language {
  if (typeof document === 'undefined') return 'en'
  return document.documentElement.dataset.language === 'en' ? 'en'
    : document.documentElement.dataset.language === 'tr' ? 'tr'
      : (typeof navigator !== 'undefined' && navigator.language.toLowerCase().startsWith('tr') ? 'tr' : 'en')
}

function apply(language: Language) {
  document.documentElement.dataset.language = language
  // Ekran okuyucu ve büyük harf dönüşümü (i → İ) sayfa diline bağlı
  document.documentElement.lang = language
}

export function initLanguage() {
  const language = savedLanguage() ?? currentLanguage()
  apply(language)
}

export function toggleLanguage() {
  const next = currentLanguage() === 'tr' ? 'en' : 'tr'
  apply(next)
  try { localStorage.setItem(STORAGE_KEY, next) } catch {}
  listeners.forEach(listener => listener())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

export function useLanguage(): Language {
  return useSyncExternalStore(subscribe, currentLanguage, currentLanguage)
}

// Sözlükten metin getirir
export function t(key: keyof typeof dictionaries.tr): string {
  return dictionaries[currentLanguage()][key]
}

// İçinde değer geçen cümleler için
export function say(tr: string, en: string): string {
  return currentLanguage() === 'tr' ? tr : en
}

export function cellLabel(cell: number, size: number): string {
  const row = Math.floor(cell / size) + 1
  const column = cell % size + 1
  return say('Satır ' + row + ', sütun ' + column, 'Row ' + row + ', column ' + column)
}
