import type { ReactNode } from 'react'
import { Search, X } from 'lucide-react'

interface Props {
  query: string
  onQuery: (q: string) => void
  tags: string[]
  activeTag: string | null
  onTag: (tag: string | null) => void
  /** Title block, shown upper-left. */
  leading?: ReactNode
}

const chip = (on: boolean) =>
  `min-h-[36px] shrink-0 rounded-full px-3.5 text-xs font-medium transition-colors ${
    on ? 'bg-arc-surface text-arc-ink ring-2 ring-arc-accent' : 'bg-white/70 text-arc-subtle hover:text-arc-ink'
  }`

export default function Toolbar({ query, onQuery, tags, activeTag, onTag, leading }: Props) {
  return (
    <div className="flex flex-col gap-2 px-4 pt-3 sm:px-8">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div className="min-w-0">{leading}</div>

        <label className="relative block w-full sm:w-72 xl:w-80">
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
      </div>

      {tags.length > 0 ? (
        <div className="scroll-hide -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:-mx-8 sm:px-8" aria-label="Filter by tag">
          <button type="button" aria-pressed={activeTag === null} onClick={() => onTag(null)} className={chip(activeTag === null)}>
            All
          </button>
          {tags.map((t) => (
            <button
              key={t}
              type="button"
              aria-pressed={activeTag === t}
              onClick={() => onTag(activeTag === t ? null : t)}
              className={chip(activeTag === t)}
            >
              {t}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  )
}
