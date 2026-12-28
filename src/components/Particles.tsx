// Konfeti, havai fişek, yıldız ve ateş böceği efektleri
import { useEffect, useRef } from 'react'

export type ParticleKind = 'confetti' | 'fireworks' | 'stars' | 'fireflies' | 'rain'

interface Particle {
  shape: 'paper' | 'dot' | 'star' | 'rocket'
  x: number
  y: number
  vx: number
  vy: number
  gravity: number
  drag: number
  size: number
  color: string
  age: number
  life: number
  turn: number
  spin: number
}

const COLORS = ['#ff5d73', '#ffc83d', '#3ecf8e', '#4aa8ff', '#b277ff', '#ff8f3d']
const GOLD = ['#ffd95a', '#ffb52e', '#fff0a8']
const between = (low: number, high: number) => low + Math.random() * (high - low)
const pick = (items: readonly string[]) => items[Math.floor(Math.random() * items.length)]

function particle(shape: Particle['shape'], x: number, y: number, angle: number, speed: number, rest: Partial<Particle> = {}): Particle {
  return {
    shape, x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, gravity: 520, drag: 1.4, size: between(5, 9),
    color: pick(COLORS), age: 0, life: between(1.4, 2.4), turn: between(0, 6), spin: between(-9, 9), ...rest,
  }
}

const UP = -Math.PI / 2

// Son `dt` saniyede doğan parçacıklar
function emit(kind: ParticleKind, x: number, y: number, width: number, time: number, dt: number): Particle[] {
  const every = (seconds: number) => Math.floor(time / seconds) !== Math.floor((time - dt) / seconds)
  const many = (count: number, make: () => Particle) => Array.from({ length: count }, make)
  const flow = (perSecond: number) => Math.floor(perSecond * dt + Math.random())
  switch (kind) {
    case 'confetti':
      return time < 2.2 && every(0.7) ? many(46, () => particle('paper', x, y, UP + between(-0.9, 0.9), between(260, 620))) : []
    case 'fireworks':
      return time < 2.4 && every(0.42)
        ? [particle('rocket', x, y, UP + between(-0.55, 0.55), between(420, 560), { gravity: 300, drag: 0.4, life: between(0.5, 0.75), size: 3 })] : []
    case 'stars':
      return time < 2.6 ? many(flow(48), () => particle('star', x, y, UP + between(-0.5, 0.5), between(260, 520), { color: pick(GOLD), size: between(5, 11) })) : []
    case 'fireflies':
      return time < 2.8 ? many(flow(34), () => particle('dot', x + between(-70, 70), y + between(-10, 45), UP, between(30, 95), {
        gravity: -18, drag: 0.2, color: pick(GOLD), size: between(2, 4.5), life: between(1.2, 2.2),
      })) : []
    case 'rain':
      return time < 1.8 ? many(flow(60), () => particle('paper', between(0, width), -12, Math.PI / 2, between(60, 190), { gravity: 120, life: between(2.6, 3.8) })) : []
  }
}

function star(context: CanvasRenderingContext2D, size: number) {
  context.beginPath()
  for (let point = 0; point < 10; point++) {
    const radius = point % 2 ? size * 0.45 : size
    context.lineTo(Math.sin(point * Math.PI / 5) * radius, -Math.cos(point * Math.PI / 5) * radius)
  }
  context.fill()
}

function draw(context: CanvasRenderingContext2D, { shape, x, y, size, color, age, life, turn }: Particle) {
  const fade = Math.min(1, (1 - age / life) * 3)
  context.save()
  context.translate(x, y)
  context.fillStyle = color
  context.globalAlpha = fade
  if (shape === 'paper') {
    // Kosinüsle daraltmak kâğıdı dönüyormuş gibi gösterir
    context.rotate(turn * 0.35)
    context.scale(1, Math.cos(turn))
    context.fillRect(-size / 2, -size * 0.35, size, size * 0.7)
  } else if (shape === 'star') {
    context.rotate(turn * 0.4)
    star(context, size)
  } else {
    const glow = shape === 'dot' ? 0.6 + 0.4 * Math.sin(age * 9 + turn) : 1
    context.globalAlpha = fade * 0.22 * glow
    context.beginPath()
    context.arc(0, 0, size * 3, 0, 7)
    context.fill()
    context.globalAlpha = fade * glow
    context.beginPath()
    context.arc(0, 0, size, 0, 7)
    context.fill()
  }
  context.restore()
}

// Efekti sayfanın üstünde bir canvas'a çizer, `anchor` elemanından başlatır
export function Particles({ kind, anchor }: { kind: ParticleKind; anchor?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const element = canvas.current
    const context = element?.getContext('2d')
    if (!element || !context || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let particles: Particle[] = []
    let time = 0
    let last: number | null = null
    let frame = 0
    const tick = (now: number) => {
      // Sekme arka plandayken kare gelmez, sınır dönüşte sıçramayı önler
      const dt = last === null ? 1 / 60 : Math.min(0.05, (now - last) / 1000)
      last = now
      time += dt
      const scale = Math.min(2, window.devicePixelRatio)
      const { clientWidth: width, clientHeight: height } = element
      if (element.width !== Math.round(width * scale) || element.height !== Math.round(height * scale)) {
        element.width = Math.round(width * scale)
        element.height = Math.round(height * scale)
      }
      const box = anchor ? document.querySelector(anchor)?.getBoundingClientRect() : undefined
      // Sayfa kaysa da parçacıklar yerinde kalır
      const { scrollX, scrollY } = window
      if (box || !anchor) {
        const x = box ? box.left + box.width / 2 + scrollX : 0
        const y = box ? box.top + box.height / 2 + scrollY : 0
        particles.push(...emit(kind, x, y, width, time, dt))
      }
      const sparks: Particle[] = []
      for (const item of particles) {
        item.age += dt
        item.vx *= Math.exp(-item.drag * dt)
        item.vy = item.vy * Math.exp(-item.drag * dt) + item.gravity * dt
        item.x += (item.vx + (item.shape === 'paper' ? Math.sin(item.turn) * 34 : 0)) * dt
        item.y += item.vy * dt
        item.turn += item.spin * dt
        if (item.shape === 'rocket' && item.age >= item.life) {
          const color = pick(COLORS)
          for (let spark = 0; spark < 44; spark++) {
            sparks.push(particle('dot', item.x, item.y, spark * Math.PI / 22, between(70, 270), {
              color: Math.random() < 0.2 ? '#fff3c4' : color, gravity: 120, drag: 2, size: between(1.4, 2.8), life: between(0.7, 1.4),
            }))
          }
        }
      }
      particles = [...particles.filter(item => item.age < item.life), ...sparks]
      context.setTransform(scale, 0, 0, scale, -scrollX * scale, -scrollY * scale)
      context.clearRect(scrollX, scrollY, width, height)
      for (const item of particles) draw(context, item)
      if (time < 3 || particles.length) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [anchor, kind])
  return <canvas className="particles" ref={canvas} aria-hidden="true" />
}
