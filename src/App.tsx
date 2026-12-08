import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import BubbleBoard from '@/components/BubbleBoard'
import HoverCard from '@/components/HoverCard'
import ModeSwitch from '@/components/ModeSwitch'
import Toolbar from '@/components/Toolbar'
import AddDialog from '@/components/AddDialog'
import ReportDialog from '@/components/ReportDialog'
import EditDialog from '@/components/EditDialog'
import { Camera } from 'lucide-react'
import { toast } from 'sonner'
import { exportBoard } from '@/lib/exportBoard'
import { useRoster } from '@/data/useRoster'
import {
  COMMUNITY,
  IS_SAMPLE,
  buildItems,
  matchesQuery,
  type BoardItem,
  type Member,
  type ViewMode,
} from '@/data/types'

const SWITCH_DELAY_MS = 180
const CLOSE_DELAY_MS = 260
/** Mouse must rest on a bubble this long before its card opens (Hiếu 2026-12-08: 1 s). Clicks open at once. */
const OPEN_DELAY_MS = 1000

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
  const [reporting, setReporting] = useState<Member | null>(null)
  const [editing, setEditing] = useState<Member | null>(null)
  const [exporting, setExporting] = useState(false)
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

  const exportPicture = async () => {
    setExporting(true)
    try {
      await exportBoard(
        visible,
        `Builder ${COMMUNITY}`,
        `${builders.length} builder · ${projectCount} dự án · avnb.0xhieu.xyz`,
      )
    } catch {
      toast.error('Không xuất được ảnh.')
    } finally {
      setExporting(false)
    }
  }

  const activeRef = useRef<Active | null>(null)
  useEffect(() => {
    activeRef.current = active
  }, [active])

  const pendingKey = useRef<string | null>(null)
  const cancelClose = useCallback(() => {
    clearTimeout(closeTimer.current)
    clearTimeout(switchTimer.current)
    pendingKey.current = null
  }, [])
  const closeReport = useCallback(() => setReporting(null), [])
  const closeEdit = useCallback(() => setEditing(null), [])
  const close = useCallback(() => {
    cancelClose()
    setActive(null)
  }, [cancelClose])

  const handleEnter = useCallback(
    (item: BoardItem, rect: DOMRect) => {
      clearTimeout(closeTimer.current)
      const current = activeRef.current
      // A pinned card stays until it is closed.
      if (current?.pinned && current.item.key !== item.key) return
      const show = () => {
        pendingKey.current = null
        setActive({ item, rect, pinned: false })
      }
      if (current) {
        clearTimeout(switchTimer.current)
        // Moving toward the open card often crosses a neighbour. Wait a moment so a
        // pass-through does not swap the card; leaving the neighbour cancels this.
        if (current.item.key !== item.key) switchTimer.current = setTimeout(show, SWITCH_DELAY_MS)
        return
      }
      // Floating bubbles slip out from under a still mouse for a moment. Re-entering the
      // same bubble keeps the running timer, so the delay counts from the first hover.
      if (pendingKey.current === item.key) return
      clearTimeout(switchTimer.current)
      pendingKey.current = item.key
      switchTimer.current = setTimeout(show, OPEN_DELAY_MS)
    },
    [],
  )

  const handleLeave = useCallback(() => {
    clearTimeout(closeTimer.current)
    if (activeRef.current) clearTimeout(switchTimer.current)
    // A short slip off the bubble does not cancel a pending open; a real leave does.
    closeTimer.current = setTimeout(() => {
      clearTimeout(switchTimer.current)
      pendingKey.current = null
      setActive((prev) => (prev?.pinned ? prev : null))
    }, CLOSE_DELAY_MS)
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
      <Toolbar
        leading={
          <div className="flex min-w-0 flex-col">
            <h1 className="display text-xl font-extrabold leading-tight lg:text-2xl">
              Builder <span className="text-arc-accent">{COMMUNITY}</span>
            </h1>
            <p className="text-xs font-semibold leading-tight text-arc-subtle tabular-nums">
              {builders.length} builder · {projectCount} dự án
            </p>
          </div>
        }
        query={query}
        onQuery={setQuery}
        tags={allTags}
        activeTag={tag}
        onTag={setTag}
      />

      <main className="relative mt-2 flex min-h-0 flex-1 flex-col">
        <BubbleBoard
          items={visible}
          total={all.length}
          paused={shown !== null}
          activeKey={shown?.item.key ?? null}
          onEnter={handleEnter}
          onLeave={handleLeave}
          onSelect={handleSelect}
          onAdd={() => {
            close()
            setAdding(true)
          }}
        />
        {visible.length === 0 ? (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center px-6 text-center">
            <p className="text-sm text-arc-subtle text-pretty">
              {all.length === 0
                ? 'Chưa có builder nào. Bấm + để thêm người đầu tiên.'
                : 'Không có bong bóng nào khớp bộ lọc.'}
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
            onReport={(member) => {
              close()
              setReporting(member)
            }}
            onEdit={(member) => {
              close()
              setEditing(member)
            }}
          />
        ) : null}
      </main>

      <footer className="flex items-center justify-between gap-4 px-4 pb-3 pt-1 sm:px-8">
        <ModeSwitch
          mode={mode}
          onMode={(m) => {
            close()
            setMode(m)
          }}
        />
        <div className="flex min-w-0 items-center gap-3">
          <p className="hidden min-w-0 truncate text-[11px] text-arc-subtle sm:block">
            {IS_SAMPLE ? 'Đang hiện dữ liệu mẫu. ' : ''}Bấm bong bóng + để thêm người hoặc dự án.
          </p>
          <button
            type="button"
            onClick={() => void exportPicture()}
            disabled={exporting || visible.length === 0}
            aria-label="Xuất ảnh"
            title="Xuất ảnh"
            className="soft flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 border-white bg-white/80 text-arc-ink disabled:opacity-50"
          >
            <Camera size={18} aria-hidden="true" />
          </button>
        </div>
      </footer>

      {reporting ? <ReportDialog member={reporting} onClose={closeReport} /> : null}
      {editing ? <EditDialog member={editing} onClose={closeEdit} /> : null}
      {adding ? <AddDialog roster={roster} onClose={() => setAdding(false)} /> : null}
    </div>
  )
}
