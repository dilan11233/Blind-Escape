// Ana sayfadaki zindan sahnesi
import knight from '../assets/knight/hero.svg'
import hall from '../assets/scene/hall.svg'
import torch from '../assets/scene/torch.svg'
import { OpeningDoor } from './Door'

export function DungeonScene() {
  return <div className="dungeon-scene" aria-hidden="true">
    <img className="scene-hall" src={hall} alt="" />
    <OpeningDoor />
    <span className="scene-light" />
    <img className="scene-torch left" src={torch} alt="" />
    <img className="scene-torch right" src={torch} alt="" />
    <img className="scene-knight" src={knight} alt="" />
    <Embers />
  </div>
}

// Meşalelerden yükselen kıvılcımlar
export function Embers() {
  return <span className="embers" aria-hidden="true">{Array.from({ length: 12 }, (_, index) => <i key={index} />)}</span>
}
