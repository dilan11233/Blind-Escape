import type { ReactNode } from 'react'
import { ArrowLeft, BookOpen } from 'lucide-react'
import { Mascot } from '../components/Mascot'
import { DIFFICULTIES } from '../config/difficulty'
import { README_INTRO } from '../config/mascot'
import { useLanguage } from '../state/language'

export function Readme({ back }: { back: () => void }) {
  const language = useLanguage()
  const isTurkish = language === 'tr'
  const sections: { id: string; title: string; body: ReactNode }[] = isTurkish ? [
    { id: 'overview', title: 'Proje hakkında', body: <p>Blind Escape, Yapay Zeka dersi için geliştirilmiş tarayıcı tabanlı bir labirent oyunudur. Oyuncu veya yapay zeka, nerede olduğunu bilmeden mantıklı kararlar vermeye çalışır. Bu problem kısmi gözlemlenebilirlik olarak adlandırılır.</p> },
    { id: 'objective', title: 'Oyunun amacı', body: <p>Rastgele seçilmiş, konumu gizli bir karede başlarsınız. Hamle hakkınız bitmeden nerede olduğunuzu çıkarın ve gerçek çıkışa ulaşın.</p> },
    { id: 'mechanics', title: 'Temel oyun kuralları', body: <ul>
      <li>Labirentler rastgeleleştirilmiş, geri izlemeli Derinlik Öncelikli Arama (DFS) ile üretilir; her iki kare arasında tek bir yol vardır.</li>
      <li>Duvara çarpsanız bile her hareket komutu bir hamle harcar.</li>
      <li>Bir hareketin başarılı olup olmadığı hemen gösterilmez; bunu sonraki taramada öğrenirsiniz.</li>
      <li>Son hamlede bile gerçek çıkışa ulaşmak anında zafer kazandırır.</li>
      <li>Hamlelerin bitmesi veya yeniden başlama sınırının aşılması oyunu bitirir.</li>
      <li>Zafer puanı: zorluk çarpanı (1–4) × (500 + kalan her hamle için 10). Tahminler en fazla 250 puan kazandırır.</li>
    </ul> },
    { id: 'modes', title: 'Oyuncu ve Yapay Zeka modları', body: <>
      <p><b>Oyuncu Modu</b> labirenti ve kapıları gösterir, konumunuzu gizler. Hareket eder, tarama yapar ve nerede olduğunuzu düşündüğünüz kareleri işaretlersiniz.</p>
      <p><b>Yapay Zeka Modu</b> kontrolü bir ajana verir. Labirent üzerinde ajanın olası konumlarını, sensör raporlarını ve karar gerekçelerini görürsünüz. Ajan labirenti ve kapı konumlarını bilir; kendi konumunu ve gerçek kapıyı bilmez. Bu bilgiler oyun sonunda açıklanır.</p>
      <p>Ajanı başlatabilir, duraklatabilir, sürdürebilir, adım adım ilerletebilir veya yeniden başlatabilirsiniz. Hız seçenekleri 0,5×, 1×, 2× ve 4× şeklindedir.</p>
    </> },
    { id: 'sensor', title: 'Sensör sistemi', body: <>
      <p>Her komut sensörü bir kademe şarj eder. Sensör dolduğunda kullanılabilir; tarama hamle harcatmaz. Tarama şunları bildirir:</p>
      <ul><li>Bulunduğunuz karenin dört yönünden hangilerinde duvar olduğunu</li><li>Son taramadan bu yana yapılan komutların başarılı mı engellenmiş mi olduğunu</li></ul>
      <p>Sensör hiçbir zaman koordinat vermez.</p>
    </> },
    { id: 'belief', title: 'İnanç durumu gösterimi', body: <>
      <p>Ajanın inanç durumu, bulunabileceği karelerin kümesidir. Her kare için oraya ulaşan başarılı/engellenmiş hareket dizileri ve hangi kapının gerçek çıkış olabileceği de izlenir.</p>
      <ul>
        <li><b>Başlangıçta</b> başka kapılardan geçmeden olası bir gerçek çıkışa ulaşabilen kareler değerlendirilir.</li>
        <li><b>Hareketten sonra</b> tüm adaylar bilinen labirentte ilerletilir. Kapıya çarpılması gerekirdi ama kapı olayı yaşanmadıysa aday elenir.</li>
        <li><b>Taramadan sonra</b> yalnızca duvar ve hareket sonuçlarıyla eşleşen adaylar kalır.</li>
        <li><b>Sahte çıkıştan sonra</b> olası yeniden başlama kareleriyle durum yeniden kurulur; gerçek olamayacak kapılar elenir.</li>
      </ul>
      <p>Izgara yeni (+), korunan (•) ve elenen (×) konumları gösterir. Başlangıçta ve yeniden başlamadan sonra tüm olası kareler yeni kabul edilir.</p>
    </> },
    { id: 'search', title: 'Yapay zeka araması ve kararları', body: <>
      <p>Ajan, inanç durumları üzerinde <b>demet araması (beam search)</b> kullanır. Sensör hazır olduğunda tarama yapar. Değilse:</p>
      <ol><li>Sonraki taramaya kadar veya en fazla üç hamle için dört yönü de simüle eder.</li><li>Planları puanlar ve her seviyede en iyi altı tanesini tutar.</li><li>En iyi planın ilk hamlesini uygular ve yeniden plan yapar.</li></ol>
      <p>Daha az olası konum bırakmak, sonraki taramayı daha bilgilendirici kılmak, olası çıkışlara yaklaşmak ve az ziyaret edilen kareleri keşfetmek puanı artırır. Engellenen ve tekrarlanan hamleler puanı düşürür. Olası çıkışlara mesafeyi bulmak için genişlik öncelikli arama kullanılır.</p>
      <p>Arama sınırlı bir ileri bakış kullandığından ajan uzun bir rota izleyebilir veya oyunu kaybedebilir.</p>
    </> },
    { id: 'difficulty', title: 'Zorluk seviyeleri', body: <div className="table-panel"><table>
      <thead><tr><th scope="col">Seviye</th><th scope="col">Labirent</th><th scope="col">Hamle</th><th scope="col">Tarama aralığı</th><th scope="col">Sahte çıkış</th><th scope="col">Ceza</th><th scope="col">Tekrar</th></tr></thead>
      <tbody>{Object.values(DIFFICULTIES).map(config => <tr key={config.id}>
        <th scope="row">{({ easy: 'Kolay', medium: 'Orta', hard: 'Zor', nightmare: 'Kabus' })[config.id]}</th><td>{config.size} × {config.size}</td><td>{config.budget}</td><td>{config.cooldown} hamle</td>
        <td>{config.falseExits}</td><td>{config.penalty}</td><td>{config.maxRestarts}</td>
      </tr>)}</tbody>
    </table></div> },
    { id: 'exits', title: 'Gerçek ve sahte çıkışlar', body: <>
      <p>Her labirentte bir gerçek çıkış bulunur. Zor ve Kabus seviyelerinde sahte çıkışlar da vardır; oyun sırasında tüm kapılar aynı görünür.</p>
      <p>Sahte çıkışa girmek ceza kadar hamle kaybettirir, sensör şarjını sıfırlar ve sizi aynı labirentte güvenli, rastgele bir kareye taşır. Bu kareden tüm sahte çıkışlardan kaçınarak gerçek çıkışa ulaşan bir yol bulunur.</p>
    </> },
    { id: 'technology', title: 'Kullanılan teknolojiler', body: <p>React, TypeScript, Vite, Tailwind CSS, Framer Motion, Lucide ikonları ve Vitest. Sunucu tarafı yoktur. İstatistikler ve tema tercihi bu tarayıcının localStorage alanında saklanır.</p> },
  ] : [
    { id: 'overview', title: 'Project overview', body: <p>Blind Escape is a browser maze game built for an Artificial Intelligence course. It shows how a person or an AI agent can act sensibly without knowing where they are, a situation called partial observability.</p> },
    { id: 'objective', title: 'Game objective', body: <p>You start in a random, unknown cell. Work out where you are and reach the real exit before your moves run out.</p> },
    { id: 'mechanics', title: 'Core game mechanics', body: <ul><li>Each maze is generated by randomized depth-first search with backtracking, so exactly one route joins any two cells.</li><li>Every movement command costs one move, even when a wall blocks it.</li><li>The game never says right away whether a move worked. You learn that from the next scan.</li><li>Reaching the real exit wins at once, even on the last move.</li><li>Running out of moves or exceeding the restart limit ends the run.</li><li>A win scores the difficulty multiplier (1 to 4) × (500 + 10 per move left). Predictions add up to 250 points.</li></ul> },
    { id: 'modes', title: 'Player Mode and AI Mode', body: <><p><b>Player Mode</b> shows the maze and its doors but not your position. You move, scan, and mark the cells where you think you are.</p><p><b>AI Mode</b> hands the controls to an agent. You see the maze with its belief state drawn on top, plus its sensor reports and reasons. The agent knows the maze layout and door locations, but not its position or which door is real. Those are revealed when the run ends.</p><p>You can start, pause, resume, step, or restart the agent, and play it at 0.5x, 1x, 2x, or 4x speed.</p></> },
    { id: 'sensor', title: 'Sensor system', body: <><p>The sensor charges by one with every command and can be used when full. Scanning costs no moves. A scan reports:</p><ul><li>which of the four sides of the current cell have walls</li><li>whether each command since the last scan succeeded or was blocked</li></ul><p>It never reports coordinates.</p></> },
    { id: 'belief', title: 'Belief state representation', body: <><p>The agent’s belief state is the set of cells it could be in. For each cell it also keeps possible sequences of successful and blocked moves that lead there, and which doors could be the real exit.</p><ul><li><b>At the start,</b> it includes every cell that can reach a possible real exit without crossing another door.</li><li><b>After a move,</b> candidates move through the known maze. Candidates that would have hit a door are dropped if no door event happened.</li><li><b>After a scan,</b> only candidates matching the walls and move results survive.</li><li><b>After a fake exit,</b> it is rebuilt from possible restart cells. Doors that can no longer be real are ruled out.</li></ul><p>The grid marks new (+), retained (•), and eliminated (×) positions. At the start and after a restart, every possible cell is marked new.</p></> },
    { id: 'search', title: 'AI search and decisions', body: <><p>The agent uses a <b>beam search over belief states</b>. It scans whenever the sensor is ready. Otherwise it:</p><ol><li>simulates all four directions, up to three moves ahead or until the next scan</li><li>scores each plan and keeps the best six at every level</li><li>plays the first move of the best plan, then plans again</li></ol><p>Plans score higher for leaving fewer possible positions, making the next scan more informative, getting closer to possible exits, and visiting less-tried cells. Blocked and repeated moves lower the score. A breadth-first search supplies distances to possible exits.</p><p>This is a limited lookahead, so the agent can take a long route or lose.</p></> },
    { id: 'difficulty', title: 'Difficulty levels', body: <div className="table-panel"><table><thead><tr><th scope="col">Level</th><th scope="col">Maze</th><th scope="col">Moves</th><th scope="col">Scan every</th><th scope="col">Fake exits</th><th scope="col">Penalty</th><th scope="col">Restarts</th></tr></thead><tbody>{Object.values(DIFFICULTIES).map(config => <tr key={config.id}><th scope="row">{config.label}</th><td>{config.size} × {config.size}</td><td>{config.budget}</td><td>{config.cooldown} moves</td><td>{config.falseExits}</td><td>{config.penalty}</td><td>{config.maxRestarts}</td></tr>)}</tbody></table></div> },
    { id: 'exits', title: 'Real and fake exits', body: <><p>Every maze has one real exit. Hard and Nightmare add fake ones, and all doors look the same during play.</p><p>Entering a fake exit costs the penalty, empties the sensor charge, and moves you to a random safe cell in the same maze. That cell always has a route to the real exit that avoids every fake one.</p></> },
    { id: 'technology', title: 'Technologies used', body: <p>React, TypeScript, Vite, Tailwind CSS, Framer Motion, Lucide icons, and Vitest. There is no backend. Statistics and your theme choice are saved in this browser’s localStorage.</p> },
  ]
  // The app routes on the URL hash, so contents entries scroll instead of linking.
  const jump = (id: string) => {
    const heading = document.getElementById('readme-' + id)
    heading?.scrollIntoView({ block: 'start' })
    heading?.focus({ preventScroll: true })
  }
  return <main className="shell contained readme-page">
    <button className="text-button back" onClick={back}><ArrowLeft size={16} /> {isTurkish ? 'Ana Sayfa' : 'Home'}</button>
    <div className="page-heading"><span className="eyebrow"><BookOpen size={16} /> {isTurkish ? 'PROJE BELGELERİ' : 'DOCUMENTATION'}</span><h1>README<span>.</span></h1>
      <p>{isTurkish ? 'Oyunun ve yapay zeka ajanının çalışma biçimi.' : 'How the game and its AI agent work.'}</p></div>
    <Mascot className="mascot-row" line={{ ...README_INTRO, text: isTurkish ? 'Duvarların ardında neler olduğunu merak mı ediyorsun? Her şey burada.' : README_INTRO.text }} />
    <div className="readme-layout">
      <nav className="panel readme-contents" aria-label={isTurkish ? 'README içeriği' : 'README contents'}>
        {sections.map(({ id, title }) => <button className="text-button" key={id} onClick={() => jump(id)}>{title}</button>)}
      </nav>
      <div className="readme-body">{sections.map(({ id, title, body }) => <section className="panel" key={id}>
        <h2 id={'readme-' + id} tabIndex={-1}>{title}</h2>{body}
      </section>)}</div>
    </div>
  </main>
}
