import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import {
  forceCollide,
  forceSimulation,
  type Simulation,
  type SimulationNodeDatum,
} from 'd3-force'
import type { BoardItem } from '@/data/types'
import MemberBubble from './MemberBubble'
import ProjectBubble from './ProjectBubble'
import AddBubble from './AddBubble'
import { circleSize } from './bubbleMetrics'
import { boardLayout, placeBubbles } from './boardLayout'

interface SimNode extends SimulationNodeDatum {
  key: string
  /** The bubble's place in the grid. */
  tx: number
  ty: number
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

const CORNERS = ['add:t', 'add:b', 'add:l', 'add:r'] as const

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

  // Every screen: the biggest grid that shows everyone without scrolling.
  const grid = useMemo(() => boardLayout(total, CORNERS.length, box.w, box.h), [total, box])
  const { compact, cell } = grid
  const stageW = box.w
  const stageH = box.h
  const addKeys = compact ? CORNERS.slice(0, 1) : CORNERS

  useEffect(() => {
    if (stageW === 0 || stageH === 0) return
    const r = cell / 2
    const homes = placeBubbles(grid, items.map((item) => item.key), addKeys, stageW)
    const draw = (key: string, x: number, y: number) => {
      positions.current.set(key, { x, y })
      const el = els.current.get(key)
      if (el) el.style.transform = `translate3d(${x - r}px, ${y - r}px, 0)`
    }
    // Phones are too tight to drift: bubbles sit exactly in their places.
    if (compact || reduced) {
      for (const [key, at] of homes) draw(key, at.x, at.y)
      return
    }

    const nodes: SimNode[] = [...homes].map(([key, at]) => {
      const from = positions.current.get(key) ?? at
      return { key, x: from.x, y: from.y, tx: at.x, ty: at.y }
    })
    // Bubbles float around their own place and are pulled back to it.
    const float = () => {
      for (const n of nodes) {
        n.vx = (n.vx ?? 0) + (n.tx - n.x!) * 0.06
        n.vy = (n.vy ?? 0) + (n.ty - n.y!) * 0.06
        if (pausedRef.current) continue
        n.vx += (Math.random() - 0.5) * 0.14
        n.vy += (Math.random() - 0.5) * 0.14
      }
    }

    const sim = forceSimulation<SimNode>(nodes)
      .velocityDecay(0.4)
      .force('float', float)
      .force('collide', forceCollide<SimNode>(circleSize(cell, false) / 2 + 2).strength(1))
      .alphaTarget(pausedRef.current ? 0 : 0.012)
      .on('tick', () => {
        for (const n of nodes) {
          draw(n.key, Math.min(Math.max(n.x!, r), stageW - r), Math.min(Math.max(n.y!, r), stageH - r))
        }
      })

    simRef.current = sim
    return () => {
      sim.stop()
      simRef.current = null
    }
    // addKeys follows compact, which is part of grid.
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
            ? `${item.project.name}, của ${[item.member, ...(item.coOwners ?? [])].map((m) => m.name).join(' và ')}`
            : `${item.member.name}, ${item.member.projects.length} dự án`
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
