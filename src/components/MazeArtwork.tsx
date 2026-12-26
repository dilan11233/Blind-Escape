import { useEffect, useRef } from 'react'
import { Crosshair } from 'lucide-react'
import { generateMaze } from '../algorithms/mazeGenerator'
import { DIFFICULTIES } from '../config/difficulty'
import { useTheme } from '../state/theme'
import { isOpen } from '../engine/movement'

function drawMaze(canvas: HTMLCanvasElement) {
  let seed = 9187
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const maze = generateMaze({ ...DIFFICULTIES.easy, size: 21 }, random)
  const context = canvas.getContext('2d')
  if (!context) return
  const step = 26
  const offset = 23
  context.clearRect(0, 0, canvas.width, canvas.height)
  context.beginPath()
  for (let row = 0; row < maze.size; row++) {
    for (let column = 0; column < maze.size; column++) {
      const cell = row * maze.size + column
      const x = column * step + offset
      const y = row * step + offset
      if (!isOpen(maze, cell, 'up')) {
        context.moveTo(x, y)
        context.lineTo(x + step, y)
      }
      if (!isOpen(maze, cell, 'left')) {
        context.moveTo(x, y)
        context.lineTo(x, y + step)
      }
    }
  }
  context.strokeStyle = getComputedStyle(canvas).getPropertyValue('--art-line')
  context.lineWidth = 2
  context.stroke()
}

export function MazeArtwork() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const theme = useTheme()
  useEffect(() => { if (canvas.current) drawMaze(canvas.current) }, [theme])
  return (
    <div className="maze-art" aria-hidden="true">
      <canvas ref={canvas} width={590} height={590} />
      <div className="art-radar">
        <div className="art-sweep" />
        <div className="art-orbit art-orbit-middle" />
        <div className="art-orbit art-orbit-inner" />
        <div className="art-axis art-axis-h" /><div className="art-axis art-axis-v" />
        <Crosshair className="art-crosshair" size={27} strokeWidth={1.3} />
        <i className="art-dot art-dot-one" /><i className="art-dot art-dot-two" />
      </div>
      <span className="art-coordinate art-coordinate-top">N</span>
      <span className="art-coordinate art-coordinate-right">E</span>
      <span className="art-coordinate art-coordinate-bottom">S</span>
      <span className="art-coordinate art-coordinate-left">W</span>
    </div>
  )
}
