// Draws the board as it is arranged on screen (the whole scroll height) into a PNG and downloads it.
import type { BoardItem } from '@/data/types'
import { circleSize, LABEL_H, rimSize, starMetrics } from '@/components/bubbleMetrics'
import { domainOf, initialsOf, tileColor } from './favicon'

const SCALE = 2
const HEADER = 80
const INK = '#16335f'

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.referrerPolicy = 'no-referrer'
    img.onload = () => resolve(img)
    img.onerror = () => resolve(null)
    img.src = src
  })
}

/** The picture inside a bubble, or null to draw initials. */
async function pictureOf(item: BoardItem, el: Element): Promise<HTMLImageElement | null> {
  if (item.project) {
    // Google's favicon service sends no CORS header, so the site icon comes through our worker.
    const { logo, url } = item.project
    return loadImage(logo ?? `/api/icon?domain=${encodeURIComponent(domainOf(url))}`)
  }
  // Reuse the avatar already on the page: the avatar service limits how often it can be asked.
  // A picture from another site would block saving the canvas: draw initials instead.
  const img = el.querySelector('img')
  if (!img || new URL(img.src, location.href).origin !== location.origin) return null
  img.loading = 'eager'
  await img.decode().catch(() => undefined)
  return img.complete && img.naturalWidth > 0 ? img : null
}

function circle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
}

function star(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.beginPath()
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5 - Math.PI / 2
    const len = i % 2 ? r * 0.5 : r
    ctx.lineTo(x + len * Math.cos(a), y + len * Math.sin(a))
  }
  ctx.closePath()
  ctx.lineJoin = 'round'
  ctx.lineWidth = 2.5
  ctx.strokeStyle = '#ffffff'
  ctx.stroke()
  ctx.fillStyle = '#ffc531'
  ctx.fill()
}

function fit(ctx: CanvasRenderingContext2D, text: string, width: number): string {
  if (ctx.measureText(text).width <= width) return text
  let cut = text
  while (cut && ctx.measureText(`${cut}…`).width > width) cut = cut.slice(0, -1)
  return `${cut}…`
}

function drawBubble(
  ctx: CanvasRenderingContext2D,
  item: BoardItem,
  picture: HTMLImageElement | null,
  left: number,
  top: number,
  cell: number,
  compact: boolean,
) {
  const d = circleSize(cell, compact)
  const r = d / 2
  const cx = left + cell / 2
  const cy = top + (compact ? cell / 2 : r)
  const name = item.project?.name ?? item.member.name

  const rim = ctx.createRadialGradient(cx, cy, 0, cx, cy, r)
  rim.addColorStop(0.58, '#ffffff')
  rim.addColorStop(0.66, '#bfdcff')
  rim.addColorStop(1, '#8fc0ff')
  circle(ctx, cx, cy, r)
  ctx.fillStyle = rim
  ctx.fill()

  const inner = r - rimSize(d)
  ctx.save()
  circle(ctx, cx, cy, inner)
  ctx.clip()
  ctx.fillStyle = item.project ? (picture ? '#ffffff' : tileColor(item.project.id)) : tileColor(item.member.id)
  ctx.fill()
  if (picture) {
    // Avatars and own logos fill the circle; site icons sit in the middle.
    const fill = !item.project || Boolean(item.project.logo)
    const side = fill ? inner * 2 : d * 0.5
    const k = (fill ? Math.max : Math.min)(side / picture.naturalWidth, side / picture.naturalHeight)
    const w = picture.naturalWidth * k
    const h = picture.naturalHeight * k
    ctx.drawImage(picture, cx - w / 2, cy - h / 2, w, h)
  } else {
    ctx.fillStyle = INK
    ctx.font = `700 ${Math.round(d * 0.34)}px 'Baloo 2', sans-serif`
    ctx.fillText(initialsOf(name), cx, cy)
  }
  ctx.restore()

  const tier = item.project ? 0 : item.member.tier
  const { size, radius } = starMetrics(d)
  const step = (Math.asin(Math.min(1, (size * 0.85) / (2 * radius))) * 360) / Math.PI
  for (let i = 0; i < tier; i++) {
    const angle = ((90 - (step * (tier - 1)) / 2 + step * i) * Math.PI) / 180
    star(ctx, cx + radius * Math.cos(angle), cy + radius * Math.sin(angle), size / 2)
  }

  if (compact) return
  ctx.fillStyle = INK
  ctx.font = `700 ${cell < 84 ? 10 : cell < 140 ? 12 : 15}px Nunito, sans-serif`
  ctx.fillText(fit(ctx, name, cell - 8), cx, top + d + 6 + (LABEL_H - 6) / 2)
}

export async function exportBoard(items: BoardItem[], title: string, subtitle: string): Promise<void> {
  const stage = document.querySelector<HTMLElement>('[data-stage]')
  if (!stage) throw new Error('board not found')
  await document.fonts.ready

  const origin = stage.getBoundingClientRect()
  const bubbles = await Promise.all(
    items.map(async (item) => {
      const el = stage.querySelector(`[data-key="${CSS.escape(item.key)}"]`)
      if (!el) return null
      const rect = el.getBoundingClientRect()
      // Read the position before waiting for the picture: bubbles keep drifting.
      const at = { left: rect.left - origin.left, top: rect.top - origin.top, cell: rect.width }
      return { item, ...at, picture: await pictureOf(item, el) }
    }),
  )

  const width = stage.clientWidth
  const height = stage.clientHeight + HEADER
  const canvas = document.createElement('canvas')
  canvas.width = width * SCALE
  canvas.height = height * SCALE
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('no canvas')
  ctx.scale(SCALE, SCALE)

  const sky = ctx.createLinearGradient(0, 0, 0, height)
  sky.addColorStop(0, '#d7eaff')
  sky.addColorStop(1, '#f8fbff')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, width, height)

  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = INK
  // Shrinks on narrow screens so the title is never cut.
  ctx.font = `800 ${Math.min(30, width / 16)}px 'Baloo 2', sans-serif`
  ctx.fillText(title, width / 2, 32)
  ctx.font = '600 13px Nunito, sans-serif'
  ctx.fillText(subtitle, width / 2, 60)

  for (const b of bubbles) {
    if (b) drawBubble(ctx, b.item, b.picture, b.left, b.top + HEADER, b.cell, 'compact' in stage.dataset)
  }

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
  if (!blob) throw new Error('export failed')
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = `avnb-bubbles-${new Date().toLocaleDateString('en-CA')}.png`
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000)
}
