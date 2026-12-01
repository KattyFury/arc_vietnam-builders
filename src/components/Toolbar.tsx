import type { ReactNode } from 'react'
import { Plus, Search, X } from 'lucide-react'
import type { ViewMode } from '@/data/types'

interface Props {
  mode: ViewMode
  onMode: (mode: ViewMode) => void
  query: string
  onQuery: (q: string) => void
  tags: string[]
  activeTag: string | null
  onTag: (tag: string | null) => void
  onAdd: () => void
  /** Title block shown at the start of the bar. */
  leading?: ReactNode
}

const MODES: { id: ViewMode; label: string }[] = [
  { id: 'people', label: 'People' },
  { id: 'projects', label: 'Projects' },
]

export default function Toolbar({
  mode,
  onMode,
  query,
  onQuery,
  tags,
  activeTag,
  onTag,
  onAdd,
  leading,
}: Props) {
  return (
    <div className="flex flex-col gap-2 px-4 pt-3 sm:px-8">
      <div className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 sm:grid-cols-[auto_1fr_auto] lg:grid-cols-[1fr_auto_1fr]">
        <div className="col-start-1 row-start-1 min-w-0 justify-self-start">{leading}</div>

        <div
          role="tablist"
          aria-label="Board view"
          className="soft col-span-2 row-start-2 inline-flex h-11 justify-self-center rounded-full border-2 border-white bg-white/80 p-1 sm:col-span-1 sm:col-start-2 sm:row-start-1"
        >
          {MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              role="tab"
              aria-selected={mode === m.id}
              onClick={() => onMode(m.id)}
              className={`h-full rounded-full px-5 text-sm font-bold transition-colors ${
                mode === m.id ? 'bg-arc-surface text-arc-ink ring-2 ring-arc-accent' : 'text-arc-subtle hover:text-arc-ink'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div className="contents lg:col-start-3 lg:row-start-1 lg:flex lg:items-center lg:justify-end lg:gap-3">
          <label className="relative col-span-2 row-start-3 block sm:col-span-3 sm:row-start-2 lg:col-auto lg:row-auto lg:w-72 xl:w-80">
            <span className="sr-only">Search members, projects or tags</span>
            <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-arc-subtle" />
            <input
              value={query}
              onChange={(e) => onQuery(e.target.value)}
              placeholder="Search builders or projects"
              className="soft h-11 w-full rounded-full border-2 border-white bg-white/80 pl-10 pr-10 text-sm text-arc-ink placeholder:text-arc-subtle focus:border-[#1e6df7] focus:outline-none"
            />
            {query ? (
              <button
                type="button"
                onClick={() => onQuery('')}
                aria-label="Clear search"
                className="absolute right-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-arc-subtle hover:text-arc-ink"
              >
                <X size={14} />
              </button>
            ) : null}
          </label>

          <button
            type="button"
            onClick={onAdd}
            className="puff col-start-2 row-start-1 inline-flex sm:col-start-3 h-11 items-center justify-self-end gap-2 rounded-full border-2 border-arc-accent bg-arc-surface px-5 text-sm font-extrabold text-arc-ink transition-colors hover:bg-[#c9defc] lg:col-auto lg:row-auto"
          >
            <Plus size={16} aria-hidden="true" />
            Add
          </button>
        </div>
      </div>

      {tags.length > 0 ? (
        <div className="scroll-hide -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:-mx-8 sm:px-8" aria-label="Filter by tag">
          <button
            type="button"
            aria-pressed={activeTag === null}
            onClick={() => onTag(null)}
            className={`min-h-[36px] shrink-0 rounded-full px-3.5 text-xs font-medium transition-colors ${
              activeTag === null ? 'bg-arc-surface text-arc-ink ring-2 ring-arc-accent' : 'bg-white/70 text-arc-subtle hover:text-arc-ink'
            }`}
          >
            All
          </button>
          {tags.map((t) => (
            <button
              key={t}
              type="button"
              aria-pressed={activeTag === t}
              onClick={() => onTag(activeTag === t ? null : t)}
              className={`min-h-[36px] shrink-0 rounded-full px-3.5 text-xs font-medium transition-colors ${
                activeTag === t ? 'bg-arc-surface text-arc-ink ring-2 ring-arc-accent' : 'bg-white/70 text-arc-subtle hover:text-arc-ink'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  )
}
