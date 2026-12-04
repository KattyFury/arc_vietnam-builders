import { useState } from 'react'
import type { Project } from '@/data/types'
import { faviconUrl, initialsOf, isMissingFavicon, tileColor } from '@/lib/favicon'
import { circleSize, LABEL_H, rimSize } from './bubbleMetrics'

interface Props {
  project: Project
  cell: number
  compact?: boolean
}

export default function ProjectBubble({ project, cell, compact = false }: Props) {
  const d = circleSize(cell, compact)
  const sources = [project.logo, faviconUrl(project.url)].filter((s): s is string => Boolean(s))
  const [index, setIndex] = useState(0)
  const src = sources[index]
  const isLogo = index === 0 && Boolean(project.logo)

  return (
    <div className={`flex flex-col items-center ${compact ? 'justify-center' : ''}`} style={{ width: cell, height: compact ? cell : undefined }}>
      <div className="soap" style={{ width: d, height: d, padding: rimSize(d) }}>
        <div
          className="flex h-full w-full items-center justify-center overflow-hidden rounded-full"
          style={{ background: src ? '#ffffff' : tileColor(project.id) }}
        >
        {src ? (
          <img
            src={src}
            alt=""
            loading="lazy"
            referrerPolicy="no-referrer"
            draggable={false}
            onError={() => setIndex((i) => i + 1)}
            onLoad={(e) => {
              if (isMissingFavicon(e.currentTarget, project.logo)) setIndex((i) => i + 1)
            }}
            className={isLogo ? 'h-full w-full object-cover' : 'object-contain'}
            style={isLogo ? undefined : { width: d * 0.5, height: d * 0.5 }}
          />
        ) : (
          <span
            className="display font-bold text-arc-ink"
            style={{ fontSize: Math.round(d * 0.36) }}
          >
            {initialsOf(project.name)}
          </span>
        )}
        </div>
      </div>
      {compact ? null : (
        <span
          className="mt-1.5 block max-w-full truncate px-1 text-center font-bold leading-tight text-arc-ink"
          style={{ fontSize: cell < 84 ? 10 : cell < 140 ? 12 : 15, height: LABEL_H - 6 }}
        >
          {project.name}
        </span>
      )}
    </div>
  )
}
