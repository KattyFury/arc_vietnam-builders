import { useState } from 'react'
import type { Member } from '@/data/types'
import { dotColor, initialsOf, tileColor } from '@/lib/favicon'
import { LABEL_H } from './bubbleMetrics'

const MAX_DOTS = 6

interface Props {
  member: Member
  /** Outer cell diameter (bubble + label). */
  cell: number
}

/** One dot per project, spaced along the lower arc of the circle. */
function ProjectDots({ member, d }: { member: Member; d: number }) {
  const total = member.projects.length
  if (total === 0) return null
  const overflow = total > MAX_DOTS
  const shown = overflow ? MAX_DOTS - 1 : total
  const count = overflow ? MAX_DOTS : total
  const dot = Math.max(8, Math.round(d * 0.15))
  const step = Math.min(24, 120 / Math.max(count - 1, 1))
  const start = 90 - (step * (count - 1)) / 2
  const r = d / 2

  return (
    <>
      {Array.from({ length: count }, (_, i) => {
        const angle = ((start + step * i) * Math.PI) / 180
        const cx = r + r * Math.cos(angle)
        const cy = r + r * Math.sin(angle)
        const isMore = overflow && i === count - 1
        const size = isMore ? dot + 8 : dot
        return (
          <span
            key={isMore ? 'more' : member.projects[i].id}
            aria-hidden="true"
            className="absolute flex items-center justify-center rounded-full font-semibold tabular-nums text-arc-bg"
            style={{
              width: size,
              height: size,
              left: cx - size / 2,
              top: cy - size / 2,
              fontSize: Math.max(7, Math.round(d * 0.1)),
              background: isMore ? '#e3ecf9' : dotColor(member.projects[i].name),
              boxShadow: '0 0 0 2px #0d1b2f',
            }}
          >
            {isMore ? `+${total - shown}` : null}
          </span>
        )
      })}
    </>
  )
}

export default function MemberBubble({ member, cell }: Props) {
  const d = cell - LABEL_H
  const [broken, setBroken] = useState(false)
  const showImage = Boolean(member.avatar) && !broken
  const builder = member.projects.length > 0

  return (
    <div className="flex flex-col items-center" style={{ width: cell }}>
      <div className="relative" style={{ width: d, height: d }}>
        <div
          className="h-full w-full overflow-hidden rounded-full transition-transform duration-200 group-hover:scale-105"
          style={{
            background: tileColor(member.id),
            boxShadow: builder
              ? '0 0 0 2px rgba(172,198,233,0.85), 0 8px 24px rgba(0,0,0,0.35)'
              : '0 0 0 1.5px rgba(255,255,255,0.14), 0 8px 24px rgba(0,0,0,0.3)',
          }}
        >
          {showImage ? (
            <img
              src={member.avatar}
              alt=""
              loading="lazy"
              referrerPolicy="no-referrer"
              draggable={false}
              onError={() => setBroken(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <span
              className="display flex h-full w-full items-center justify-center font-semibold text-arc-ink/90"
              style={{ fontSize: Math.round(d * 0.34) }}
            >
              {initialsOf(member.name)}
            </span>
          )}
        </div>
        <ProjectDots member={member} d={d} />
      </div>
      <span
        className="mt-1.5 block max-w-full truncate px-1 text-center font-medium leading-tight text-arc-ink/90"
        style={{ fontSize: cell < 84 ? 10 : 12, height: LABEL_H - 6 }}
      >
        {member.name}
      </span>
    </div>
  )
}
