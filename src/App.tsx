import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import BubbleBoard from '@/components/BubbleBoard'
import HoverCard from '@/components/HoverCard'
import Toolbar from '@/components/Toolbar'
import AddDialog from '@/components/AddDialog'
import { useRoster } from '@/data/useRoster'
import {
  COMMUNITY,
  IS_SAMPLE,
  buildItems,
  matchesQuery,
  type BoardItem,
  type ViewMode,
} from '@/data/types'

const SWITCH_DELAY_MS = 180
const CLOSE_DELAY_MS = 260

interface Active {
  item: BoardItem
  rect: DOMRect
  pinned: boolean
}

export default function App() {
  const [mode, setMode] = useState<ViewMode>('people')
  const [query, setQuery] = useState('')
  const [tag, setTag] = useState<string | null>(null)
  const [active, setActive] = useState<Active | null>(null)
  const [adding, setAdding] = useState(false)
  const roster = useRoster()
  const { builders } = roster
  const projectCount = useMemo(() => builders.reduce((n, m) => n + m.projects.length, 0), [builders])
  const allTags = useMemo(() => [...new Set(builders.flatMap((m) => m.tags))].sort(), [builders])
  const closeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const switchTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  const all = useMemo(() => buildItems(builders, mode), [builders, mode])
  const visible = useMemo(
    () =>
      all.filter(
        (item) =>
          matchesQuery(item, query) &&
          (tag === null || item.member.tags.includes(tag)),
      ),
    [all, query, tag],
  )

  const shown = active && visible.some((v) => v.key === active.item.key) ? active : null

  const activeRef = useRef<Active | null>(null)
  useEffect(() => {
    activeRef.current = active
  }, [active])

  const cancelClose = useCallback(() => {
    clearTimeout(closeTimer.current)
    clearTimeout(switchTimer.current)
  }, [])
  const close = useCallback(() => {
    cancelClose()
    setActive(null)
  }, [cancelClose])

  const handleEnter = useCallback(
    (item: BoardItem, rect: DOMRect) => {
      cancelClose()
      const current = activeRef.current
      // A pinned card stays until it is closed.
      if (current?.pinned && current.item.key !== item.key) return
      const show = () => setActive({ item, rect, pinned: false })
      if (current && current.item.key !== item.key) {
        // Moving toward the open card often crosses a neighbour. Wait a moment so a
        // pass-through does not swap the card; leaving the neighbour cancels this.
        switchTimer.current = setTimeout(show, SWITCH_DELAY_MS)
      } else if (!current) {
        show()
      }
    },
    [cancelClose],
  )

  const handleLeave = useCallback(() => {
    clearTimeout(closeTimer.current)
    clearTimeout(switchTimer.current)
    closeTimer.current = setTimeout(() => setActive((prev) => (prev?.pinned ? prev : null)), CLOSE_DELAY_MS)
  }, [])

  const handleSelect = useCallback(
    (item: BoardItem, rect: DOMRect) => {
      cancelClose()
      setActive((prev) => (prev?.pinned && prev.item.key === item.key ? null : { item, rect, pinned: true }))
    },
    [cancelClose],
  )

  // Close the card on Escape and on outside press.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close()
    }
    const onDown = (e: PointerEvent) => {
      const target = e.target as Element | null
      if (!target?.closest('[data-hovercard],[data-bubble]')) close()
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('pointerdown', onDown)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('pointerdown', onDown)
    }
  }, [close])

  return (
    <div className="flex h-dvh flex-col">
      <header className="px-4 pb-3 pt-4 sm:px-8 sm:pb-4 sm:pt-6">
        <p className="soft hidden sm:inline-block rounded-full bg-white/80 px-3 py-1 text-xs font-extrabold text-arc-accent">Community hub</p>
        <h1 className="display text-2xl font-extrabold leading-tight text-balance sm:mt-2 sm:text-5xl">{COMMUNITY} Builder <span className="text-arc-accent">Bubbles</span></h1>
        <p className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-arc-subtle tabular-nums">
          <span>
            <strong className="font-semibold text-arc-ink">{builders.length}</strong> builders
          </span>
          <span>
            <strong className="font-semibold text-arc-ink">{projectCount}</strong> projects
          </span>
        </p>
      </header>

      <Toolbar
        mode={mode}
        onMode={(m) => {
          close()
          setMode(m)
        }}
        query={query}
        onQuery={setQuery}
        tags={allTags}
        activeTag={tag}
        onTag={setTag}
        onAdd={() => {
          close()
          setAdding(true)
        }}
      />

      <main className="relative mt-3 flex min-h-0 flex-1 flex-col">
        <BubbleBoard
          items={visible}
          total={all.length}
          paused={shown !== null}
          activeKey={shown?.item.key ?? null}
          onEnter={handleEnter}
          onLeave={handleLeave}
          onSelect={handleSelect}
        />
        {visible.length === 0 ? (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center px-6 text-center">
            <p className="text-sm text-arc-subtle text-pretty">
              {all.length === 0
                ? 'No builders yet. Use Add to create the first one.'
                : 'No bubbles match these filters.'}
            </p>
          </div>
        ) : null}
        {shown ? (
          <HoverCard
            item={shown.item}
            rect={shown.rect}
            pinned={shown.pinned}
            onHoverIn={cancelClose}
            onHoverOut={handleLeave}
            onClose={close}
          />
        ) : null}
      </main>

      <footer className="px-4 py-2 text-[11px] text-arc-subtle sm:px-8">
        {IS_SAMPLE ? 'Showing sample data. ' : ''}Use Add to add a person or a project, or edit src/data/members.json.
      </footer>

      {adding ? <AddDialog roster={roster} onClose={() => setAdding(false)} /> : null}
    </div>
  )
}
