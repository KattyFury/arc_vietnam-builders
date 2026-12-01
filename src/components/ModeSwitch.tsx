import type { ViewMode } from '@/data/types'

interface Props {
  mode: ViewMode
  onMode: (mode: ViewMode) => void
}

const MODES: { id: ViewMode; label: string }[] = [
  { id: 'people', label: 'People' },
  { id: 'projects', label: 'Projects' },
]

export default function ModeSwitch({ mode, onMode }: Props) {
  return (
    <div
      role="tablist"
      aria-label="Board view"
      className="soft inline-flex h-11 rounded-full border-2 border-white bg-white/80 p-1"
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
  )
}
