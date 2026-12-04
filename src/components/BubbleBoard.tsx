import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import {
  forceCollide,
  forceSimulation,
  forceX,
  forceY,
  type Simulation,
  type SimulationNodeDatum,
} from 'd3-force'
import type { BoardItem } from '@/data/types'
import MemberBubble from './MemberBubble'
import ProjectBubble from './ProjectBubble'
import AddBubble from './AddBubble'
import { COMPACT_W, MAX_CELL, MIN_CELL } from './bubbleMetrics'
import { compactLayout, compactPoint } from './compactLayout'

interface SimNode extends SimulationNodeDatum {
  key: string
  /** Corner anchor for the + bubbles. */
  tx?: number
  ty?: number
  x: number
  y: number
}

interface Props {
  /** Items currently visible after search and filters. */
  items: BoardItem[]
  /** Item count of the whole view; keeps bubble size stable while filtering. */
  total: number
  /** Stop the drift (a hover card is open). */
  paused: boolean
  activeKey: string | null
  onEnter: (item: BoardItem, rect: DOMRect) => void
  onLeave: () => void
  onSelect: (item: BoardItem, rect: DOMRect) => void
  /** Opens the Add dialog from the four corner + bubbles. */
  onAdd: () => void
}

const DENSITY = 0.55
const CORNERS = ['add:t', 'add:b', 'add:l', 'add:r'] as const
const CORNER_PAD = 6
/** Tighter fill for a board that scrolls; spare height would show as a gap above the cluster. */
const SCROLL_DENSITY = 0.66

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export default function BubbleBoard({
  items,
  total,
  paused,
  activeKey,
  onEnter,
  onLeave,
  onSelect,
  onAdd,
}: Props) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const [box, setBox] = useState({ w: 0, h: 0 })
  const els = useRef(new Map<string, HTMLDivElement>())
  const positions = useRef(new Map<string, { x: number; y: number }>())
  const simRef = useRef<Simulation<SimNode, undefined> | null>(null)
  const pausedRef = useRef(paused)
  const [reduced] = useState(prefersReducedMotion)

  useLayoutEffect(() => {
    const el = wrapRef.current
    if (!el) return
    const measure = () => setBox({ w: el.clientWidth, h: el.clientHeight })
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const compact = box.w > 0 && box.w < COMPACT_W
  // Phones: a still honeycomb sized so everyone fits, with a single + bubble after the last one.
  const grid = useMemo(
    () => (compact ? compactLayout(total + 1, box.w, box.h) : null),
    [compact, total, box],
  )
  const addKeys = compact ? CORNERS.slice(0, 1) : CORNERS

  const { cell, stageH } = useMemo(() => {
    if (grid) return { cell: grid.cell, stageH: grid.height }
    const n = Math.max(total, 1) + CORNERS.length
    const { w, h } = box
    if (w === 0 || h === 0) return { cell: MIN_CELL, stageH: h }
    const ideal = Math.sqrt((4 * DENSITY * w * h) / (n * Math.PI))
    const c = Math.min(MAX_CELL, Math.max(MIN_CELL, ideal))
    const needed = (n * Math.PI * c * c) / 4 / SCROLL_DENSITY / w
    return { cell: Math.round(c), stageH: Math.max(h, Math.ceil(needed)) }
  }, [box, total, grid])

  const stageW = box.w

  useEffect(() => {
    if (stageW === 0 || stageH === 0) return
    const r = cell / 2
    if (grid) {
      const keys = [...items.map((item) => item.key), CORNERS[0]]
      keys.forEach((key, i) => {
        const at = compactPoint(grid, i, keys.length, stageW)
        positions.current.set(key, at)
        const el = els.current.get(key)
        if (el) el.style.transform = `translate3d(${at.x - r}px, ${at.y - r}px, 0)`
      })
      return
    }
    const nodes: SimNode[] = items.map((item) => {
      const known = positions.current.get(item.key)
      const spread = Math.min(stageW, stageH) * 0.25
      return {
        key: item.key,
        x: known ? Math.min(Math.max(known.x, r), stageW - r) : stageW / 2 + (Math.random() - 0.5) * spread,
        y: known ? Math.min(Math.max(known.y, r), stageH - r) : stageH / 2 + (Math.random() - 0.5) * spread,
      }
    })

    const edge = r + CORNER_PAD
    const corners: SimNode[] = CORNERS.map((key) => {
      // Middle of the top, bottom, left and right edges.
      const x = key === 'add:l' ? edge : key === 'add:r' ? stageW - edge : stageW / 2
      const y = key === 'add:t' ? edge : key === 'add:b' ? stageH - edge : stageH / 2
      const known = positions.current.get(key)
      return {
        key,
        x: known ? Math.min(Math.max(known.x, r), stageW - r) : x,
        y: known ? Math.min(Math.max(known.y, r), stageH - r) : y,
        tx: x,
        ty: y,
      }
    })
    nodes.unshift(...corners)
    // Corner + bubbles float like the others but are pulled back to their corner.
    const anchor = () => {
      for (const n of corners) {
        n.vx = (n.vx ?? 0) + (n.tx! - n.x) * 0.06
        n.vy = (n.vy ?? 0) + (n.ty! - n.y) * 0.06
      }
    }

    const aspect = Math.min(stageH / stageW, 1)
    const inverse = Math.min(stageW / stageH, 1)
    const wander = () => {
      if (pausedRef.current || reduced) return
      for (const n of nodes) {
        if (n.fx != null) continue
        n.vx = (n.vx ?? 0) + (Math.random() - 0.5) * 0.14
        n.vy = (n.vy ?? 0) + (Math.random() - 0.5) * 0.14
      }
    }

    const sim = forceSimulation<SimNode>(nodes)
      .velocityDecay(0.4)
      .force('x', forceX<SimNode>(stageW / 2).strength((n) => (n.tx == null ? 0.03 * aspect : 0)))
      .force('y', forceY<SimNode>(stageH / 2).strength((n) => (n.ty == null ? 0.03 * inverse : 0)))
      .force('anchor', anchor)
      .force('collide', forceCollide<SimNode>(r + 2).strength(1).iterations(3))
      .force('wander', wander)
      .alphaTarget(reduced || pausedRef.current ? 0 : 0.012)
      .on('tick', () => {
        for (const n of nodes) {
          n.x = Math.min(Math.max(n.x, r), stageW - r)
          n.y = Math.min(Math.max(n.y, r), stageH - r)
          positions.current.set(n.key, { x: n.x, y: n.y })
          const el = els.current.get(n.key)
          if (el) el.style.transform = `translate3d(${n.x - r}px, ${n.y - r}px, 0)`
        }
      })

    simRef.current = sim
    return () => {
      sim.stop()
      simRef.current = null
    }
  }, [items, cell, stageW, stageH, reduced, grid])

  useEffect(() => {
    pausedRef.current = paused
    simRef.current?.alphaTarget(paused || reduced ? 0 : 0.012).restart()
  }, [paused, reduced])

  return (
    <div
      ref={wrapRef}
      className="scroll-hide relative min-h-0 flex-1 overflow-y-auto overflow-x-hidden"
    >
      <div data-stage data-compact={compact || undefined} className="relative w-full" style={{ height: stageH || '100%' }}>
        {items.map((item) => {
          const label = item.project
            ? `${item.project.name}, by ${item.member.name}`
            : `${item.member.name}, ${item.member.projects.length} projects`
          return (
            <div
              key={item.key}
              data-key={item.key}
              ref={(el) => {
                if (el) {
                  els.current.set(item.key, el)
                  const known = positions.current.get(item.key)
                  if (known) el.style.transform = `translate3d(${known.x - cell / 2}px, ${known.y - cell / 2}px, 0)`
                } else {
                  els.current.delete(item.key)
                }
              }}
              className="bubble-cell"
              style={{ width: cell, height: cell, transform: 'translate3d(-999px,-999px,0)' }}
            >
              <button
                type="button"
                data-bubble
                aria-label={label}
                aria-expanded={activeKey === item.key}
                onPointerEnter={(e) => {
                  if (e.pointerType === 'mouse') onEnter(item, e.currentTarget.getBoundingClientRect())
                }}
                onPointerLeave={(e) => {
                  if (e.pointerType === 'mouse') onLeave()
                }}
                onFocus={(e) => onEnter(item, e.currentTarget.getBoundingClientRect())}
                onBlur={onLeave}
                onClick={(e) => onSelect(item, e.currentTarget.getBoundingClientRect())}
                className="bubble-in group block cursor-pointer rounded-full bg-transparent p-0 outline-none focus-visible:ring-2 focus-visible:ring-[#1e6df7]"
                style={{ width: cell, height: cell, borderRadius: '9999px' }}
              >
                {item.kind === 'member' ? (
                  <MemberBubble member={item.member} cell={cell} compact={compact} />
                ) : item.project ? (
                  <ProjectBubble project={item.project} cell={cell} compact={compact} />
                ) : null}
              </button>
            </div>
          )
        })}
        {addKeys.map((key) => (
          <div
            key={key}
            ref={(el) => {
              if (el) els.current.set(key, el)
              else els.current.delete(key)
            }}
            className="bubble-cell"
            style={{ width: cell, height: cell, transform: 'translate3d(-999px,-999px,0)' }}
          >
            <AddBubble cell={cell} compact={compact} onClick={onAdd} />
          </div>
        ))}
      </div>
    </div>
  )
}
