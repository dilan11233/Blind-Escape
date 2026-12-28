import closed from '../assets/door/closed.svg'
import frame from '../assets/door/frame.svg'
import leaf from '../assets/door/leaf.svg'

// Bütün kapılar aynı görseli kullanır, gerçek kapı belli olmaz
export function Door() {
  return <img className="door-image" src={closed} alt="" draggable={false} />
}

export function OpeningDoor() {
  return <span className="opening-door">
    <img src={frame} alt="" draggable={false} />
    <img className="door-leaf" src={leaf} alt="" draggable={false} />
  </span>
}
