import { useLayoutEffect, useRef, useState } from 'react'
import { ExternalLink, Flag, Pencil, X } from 'lucide-react'
import { BASE_FILE, type BoardItem, type Member } from '@/data/types'
import { domainOf, faviconUrl, initialsOf, safeHref, tileColor } from '@/lib/favicon'

interface Props {
  item: BoardItem
  rect: DOMRect
  pinned: boolean
  onHoverIn: () => void
  onHoverOut: () => void
  onClose: () => void
  onReport: (member: Member) => void
  onEdit: (member: Member) => void
}

const CARD_W = 300
const GAP = 4
const EDGE = 12

function SmallAvatar({ member }: { member: Member }) {
  const [broken, setBroken] = useState(false)
  return member.avatar && !broken ? (
    <img
      src={member.avatar}
      alt=""
      referrerPolicy="no-referrer"
      onError={() => setBroken(true)}
      className="h-10 w-10 shrink-0 rounded-full object-cover"
    />
  ) : (
    <span
      className="display flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold"
      style={{ background: tileColor(member.id) }}
    >
      {initialsOf(member.name)}
    </span>
  )
}

function ProjectIcon({ url, logo, name }: { url: string; logo?: string; name: string }) {
  const sources = [logo, faviconUrl(url)].filter((s): s is string => Boolean(s))
  const [i, setI] = useState(0)
  return sources[i] ? (
    <img
      src={sources[i]}
      alt=""
      referrerPolicy="no-referrer"
      onError={() => setI((n) => n + 1)}
      className="h-10 w-10 shrink-0 rounded-full bg-[#eef6ff] object-contain p-2"
    />
  ) : (
    <span className="display flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-arc-surface text-sm font-bold">
      {initialsOf(name)}
    </span>
  )
}

function LinkRow({ name, url }: { name: string; url: string }) {
  const href = safeHref(url)
  const content = (
    <>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[13px] font-medium text-arc-ink">{name}</span>
        <span className="block truncate text-[11px] text-arc-subtle">{domainOf(url) || url}</span>
      </span>
      {href ? <ExternalLink size={14} className="shrink-0 text-arc-subtle" aria-hidden="true" /> : null}
    </>
  )
  return href ? (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="flex min-h-[44px] items-center gap-2 rounded-xl bg-[#eef6ff] px-3 py-2 transition-colors hover:bg-[#dcebff] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#1e6df7]"
    >
      {content}
    </a>
  ) : (
    <div className="flex min-h-[44px] items-center gap-2 rounded-xl bg-[#eef6ff] px-3 py-2">{content}</div>
  )
}

export default function HoverCard({ item, rect, pinned, onHoverIn, onHoverOut, onClose, onReport, onEdit }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null)
  const sheet = typeof window !== 'undefined' && window.innerWidth < 640
  const { member, project } = item
  const owners = [member, ...(item.coOwners ?? [])]

  useLayoutEffect(() => {
    if (sheet) return
    const el = ref.current
    if (!el) return
    const vw = window.innerWidth
    const vh = window.innerHeight
    const h = el.offsetHeight
    let left = rect.right + GAP
    if (left + CARD_W > vw - EDGE) left = rect.left - CARD_W - GAP
    if (left < EDGE) left = Math.min(Math.max(rect.left + rect.width / 2 - CARD_W / 2, EDGE), vw - CARD_W - EDGE)
    let top = rect.top + rect.height / 2 - h / 2
    top = Math.min(Math.max(top, EDGE), vh - h - EDGE)
    setPos({ left, top })
  }, [rect, sheet, item.key])

  const style = sheet
    ? { left: EDGE, right: EDGE, bottom: EDGE }
    : { left: pos?.left ?? 0, top: pos?.top ?? 0, width: CARD_W, visibility: pos ? ('visible' as const) : ('hidden' as const) }

  return (
    <div
      ref={ref}
      data-hovercard
      role="dialog"
      aria-label={project ? project.name : member.name}
      onPointerEnter={onHoverIn}
      onPointerLeave={onHoverOut}
      className="card-in fixed z-40 max-h-[70dvh] overflow-y-auto rounded-2xl border-2 border-white bg-white/95 p-4 shadow-[0_20px_50px_rgba(45,105,195,0.28)] backdrop-blur-xl"
      style={style}
    >
      {pinned ? (
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng"
          className="absolute right-2 top-2 flex h-9 w-9 items-center justify-center rounded-full text-arc-subtle hover:bg-[#dcebff] hover:text-arc-ink"
        >
          <X size={16} />
        </button>
      ) : null}

      {project ? (
        <>
          <div className="flex items-center gap-3 pr-8">
            <ProjectIcon url={project.url} logo={project.logo} name={project.name} />
            <div className="min-w-0">
              <p className="display truncate text-base font-semibold text-balance">{project.name}</p>
              <p className="truncate text-xs text-arc-subtle">Dự án của {owners.map((m) => m.name).join(' và ')}</p>
            </div>
          </div>
          <div className="mt-3 grid gap-1.5">
            <LinkRow name="Mở website" url={project.url} />
          </div>
          {owners.map((m, i) => (
            <div key={m.id} className={`flex items-start gap-2.5 ${i === 0 ? 'mt-3 border-t border-[#d5e6ff] pt-3' : 'mt-2'}`}>
              <SmallAvatar member={m} />
              <div className="min-w-0">
                <p className="truncate text-[13px] font-medium">{m.name}</p>
                {m.bio ? <p className="text-pretty text-xs leading-snug text-arc-subtle">{m.bio}</p> : null}
              </div>
            </div>
          ))}
        </>
      ) : (
        <>
          <div className="flex items-center gap-3 pr-8">
            <SmallAvatar member={member} />
            <div className="min-w-0">
              <p className="display truncate text-base font-semibold">{member.name}</p>
              <p className="text-xs text-arc-subtle">
                {member.projects.length === 0
                  ? 'Chưa có dự án'
                  : `${member.projects.length} dự án`}
              </p>
            </div>
          </div>
          {member.bio ? <p className="mt-3 text-pretty text-[13px] leading-snug text-arc-ink/85">{member.bio}</p> : null}
          {member.projects.length > 0 ? (
            <div className="mt-3 grid gap-1.5">
              {member.projects.map((p) => (
                <LinkRow key={p.id} name={p.name} url={p.url} />
              ))}
            </div>
          ) : null}
        </>
      )}

      {member.tags.length > 0 ? (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {member.tags.map((t) => (
            <span key={t} className="rounded-full bg-[#dcebff] px-2.5 py-1 text-[11px] text-arc-ink/80">
              {t}
            </span>
          ))}
        </div>
      ) : null}

      <div className="mt-3 flex flex-wrap gap-x-4">
        {member.arcHouse && safeHref(member.arcHouse) ? (
          <a
            href={safeHref(member.arcHouse)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-medium text-arc-accent hover:text-[#1553c4]"
          >
            Hồ sơ Arc House <ExternalLink size={12} aria-hidden="true" />
          </a>
        ) : null}
        {member.x && safeHref(member.x) ? (
          <a
            href={safeHref(member.x)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-medium text-arc-accent hover:text-[#1553c4]"
          >
            Hồ sơ X <ExternalLink size={12} aria-hidden="true" />
          </a>
        ) : null}
        <button
          type="button"
          onClick={() => onEdit(member)}
          className="ml-auto inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-2 text-xs font-medium text-arc-subtle"
        >
          <Pencil size={12} aria-hidden="true" /> Sửa
        </button>
        {/* Reports are checked against members.json, so approved visitor additions have none. */}
        {BASE_FILE.members?.some((m) => m.id === member.id) ? (
          <button
            type="button"
            onClick={() => onReport(member)}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-2 text-xs font-medium text-arc-subtle"
          >
            <Flag size={12} aria-hidden="true" /> Báo cáo
          </button>
        ) : null}
      </div>
    </div>
  )
}
