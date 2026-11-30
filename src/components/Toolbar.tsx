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
}: Props) {
  return (
    <div className="flex flex-col gap-3 px-4 sm:px-8">
      <div className="flex flex-wrap items-center gap-3">
        <div
          role="tablist"
          aria-label="Board view"
          className="inline-flex rounded-full soft border-2 border-white bg-white/80 p-1"
        >
          {MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              role="tab"
              aria-selected={mode === m.id}
              onClick={() => onMode(m.id)}
              className={`min-h-[40px] rounded-full px-5 text-sm font-semibold transition-colors ${
                mode === m.id ? 'bg-arc-accent text-arc-bg' : 'text-arc-ink/75 hover:text-arc-ink'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <label className="relative min-w-[180px] flex-1 max-sm:order-last max-sm:basis-full sm:max-w-sm">
          <span className="sr-only">Search members, projects or tags</span>
          <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-arc-subtle" />
          <input
            value={query}
            onChange={(e) => onQuery(e.target.value)}
            placeholder="Search name, project or tag"
            className="h-11 w-full rounded-full soft border-2 border-white bg-white/80 pl-10 pr-10 text-sm text-arc-ink placeholder:text-arc-subtle focus:border-[#1e6df7] focus:outline-none"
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
          className="ml-auto inline-flex min-h-[44px] items-center gap-2 rounded-full puff bg-arc-accent px-5 text-sm font-extrabold text-arc-bg transition-colors hover:bg-[#3d82ff]"
        >
          <Plus size={16} aria-hidden="true" />
          Add
        </button>
      </div>

      {tags.length > 0 ? (
        <div className="scroll-hide -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:-mx-8 sm:px-8" aria-label="Filter by tag">
          <button
            type="button"
            aria-pressed={activeTag === null}
            onClick={() => onTag(null)}
            className={`min-h-[36px] shrink-0 rounded-full px-3.5 text-xs font-medium transition-colors ${
              activeTag === null ? 'bg-arc-accent text-white' : 'bg-white/70 text-arc-subtle hover:text-arc-ink'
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
                activeTag === t ? 'bg-arc-accent text-white' : 'bg-white/70 text-arc-subtle hover:text-arc-ink'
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
