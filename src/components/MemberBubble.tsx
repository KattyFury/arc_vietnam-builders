import { useState } from 'react'
import { Star } from 'lucide-react'
import type { Member } from '@/data/types'
import { initialsOf, tileColor } from '@/lib/favicon'
import { circleSize, LABEL_H, rimSize, starMetrics } from './bubbleMetrics'

interface Props {
  member: Member
  /** Outer cell diameter (bubble + label). */
  cell: number
  compact?: boolean
}

/** Arc House Architect badge: one star per tier, along the lower arc of the circle. */
function TierStars({ tier, d }: { tier: number; d: number }) {
  if (tier < 1) return null
  const { size, radius } = starMetrics(d)
  // Wider apart on small circles so neighbouring stars do not cover each other.
  const step = (Math.asin(Math.min(1, (size * 0.85) / (2 * radius))) * 360) / Math.PI
  const start = 90 - (step * (tier - 1)) / 2
  const r = d / 2

  return (
    <>
      {Array.from({ length: tier }, (_, i) => {
        const angle = ((start + step * i) * Math.PI) / 180
        return (
          <Star
            key={i}
            aria-hidden="true"
            size={size}
            strokeWidth={2}
            className="absolute z-10 fill-[#ffc531] text-white drop-shadow-[0_2px_3px_rgba(45,105,195,0.45)]"
            style={{ left: r + radius * Math.cos(angle) - size / 2, top: r + radius * Math.sin(angle) - size / 2 }}
          />
        )
      })}
    </>
  )
}

export default function MemberBubble({ member, cell, compact = false }: Props) {
  const d = circleSize(cell, compact)
  const [broken, setBroken] = useState(false)
  const showImage = Boolean(member.avatar) && !broken

  return (
    <div className={`flex flex-col items-center ${compact ? 'justify-center' : ''}`} style={{ width: cell, height: compact ? cell : undefined }}>
      <div className="relative" style={{ width: d, height: d }}>
        <div className="soap h-full w-full" style={{ padding: rimSize(d) }}>
          <div className="h-full w-full overflow-hidden rounded-full" style={{ background: tileColor(member.id) }}>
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
              className="display flex h-full w-full items-center justify-center font-bold text-arc-ink"
              style={{ fontSize: Math.round(d * 0.34) }}
            >
              {initialsOf(member.name)}
            </span>
          )}
          </div>
        </div>
        <TierStars tier={member.tier} d={d} />
      </div>
      {compact ? null : (
        <span
          className="mt-1.5 block max-w-full truncate px-1 text-center font-bold leading-tight text-arc-ink"
          style={{ fontSize: cell < 84 ? 10 : cell < 140 ? 12 : 15, height: LABEL_H - 6 }}
        >
          {member.name}
        </span>
      )}
    </div>
  )
}
