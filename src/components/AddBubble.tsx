import { Plus } from 'lucide-react'
import { tileColor } from '@/lib/favicon'
import { circleSize, LABEL_H, rimSize } from './bubbleMetrics'

interface Props {
  cell: number
  compact?: boolean
  onClick: () => void
}

/** An empty bubble with a plus icon. It sits in a board corner and opens the Add dialog. */
export default function AddBubble({ cell, compact = false, onClick }: Props) {
  const d = circleSize(cell, compact)
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Add a builder or project"
      className="bubble-in group block cursor-pointer rounded-full bg-transparent p-0 outline-none focus-visible:ring-2 focus-visible:ring-[#1e6df7]"
      style={{ width: cell, height: cell }}
    >
      <div className={`flex flex-col items-center ${compact ? 'justify-center' : ''}`} style={{ width: cell, height: compact ? cell : undefined }}>
        <div className="soap" style={{ width: d, height: d, padding: rimSize(d) }}>
          <div
            className="flex h-full w-full items-center justify-center rounded-full opacity-90 transition-opacity group-hover:opacity-100"
            style={{ background: tileColor('add') }}
          >
            <Plus size={Math.round(d * 0.4)} strokeWidth={2.5} className="text-arc-ink" aria-hidden="true" />
          </div>
        </div>
        {compact ? null : (
          <span
            className="mt-1.5 block text-center font-bold leading-tight text-arc-ink"
            style={{ fontSize: cell < 84 ? 10 : cell < 140 ? 12 : 15, height: LABEL_H - 6 }}
          >
            Add
          </span>
        )}
      </div>
    </button>
  )
}
