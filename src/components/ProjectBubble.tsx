import { useState } from 'react'
import type { Project } from '@/data/types'
import { faviconUrl, initialsOf, tileColor } from '@/lib/favicon'
import { LABEL_H } from './bubbleMetrics'

interface Props {
  project: Project
  cell: number
}

export default function ProjectBubble({ project, cell }: Props) {
  const d = cell - LABEL_H
  const sources = [project.logo, faviconUrl(project.url)].filter((s): s is string => Boolean(s))
  const [index, setIndex] = useState(0)
  const src = sources[index]
  const isLogo = index === 0 && Boolean(project.logo)

  return (
    <div className="flex flex-col items-center" style={{ width: cell }}>
      <div
        className="relative flex items-center justify-center overflow-hidden rounded-full transition-transform duration-200 group-hover:scale-105"
        style={{
          width: d,
          height: d,
          background: src ? (isLogo ? '#f9faf3' : '#e3ecf9') : tileColor(project.id),
          boxShadow: '0 0 0 2px rgba(172,198,233,0.85), 0 8px 24px rgba(0,0,0,0.35)',
        }}
      >
        {src ? (
          <img
            src={src}
            alt=""
            loading="lazy"
            referrerPolicy="no-referrer"
            draggable={false}
            onError={() => setIndex((i) => i + 1)}
            className={isLogo ? 'h-full w-full object-cover' : 'object-contain'}
            style={isLogo ? undefined : { width: d * 0.5, height: d * 0.5 }}
          />
        ) : (
          <span
            className="display font-semibold text-arc-ink/90"
            style={{ fontSize: Math.round(d * 0.36) }}
          >
            {initialsOf(project.name)}
          </span>
        )}
      </div>
      <span
        className="mt-1.5 block max-w-full truncate px-1 text-center font-medium leading-tight text-arc-ink/90"
        style={{ fontSize: cell < 84 ? 10 : 12, height: LABEL_H - 6 }}
      >
        {project.name}
      </span>
    </div>
  )
}
