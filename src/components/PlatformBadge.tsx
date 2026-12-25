import type { Platform, Vibe } from '../types'
import { VIBE_META } from '../data/catalog'

export function PlatformBadge({ platform, size = 'sm' }: { platform: Platform; size?: 'xs' | 'sm' }) {
  const sizeClass = size === 'xs' ? 'text-[10px] px-1.5 py-0.5' : 'text-xs px-2 py-0.5'

  if (platform === 'disney') {
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-full font-semibold border bg-blue-600/25 text-blue-200 border-blue-400/40 ${sizeClass}`}
      >
        <span className="h-1.5 w-1.5 rounded-full bg-blue-400" />
        Disney+
      </span>
    )
  }

  if (platform === 'prime') {
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-full font-semibold border bg-cyan-500/20 text-cyan-200 border-cyan-400/40 ${sizeClass}`}
      >
        <span className="h-1.5 w-1.5 rounded-full bg-cyan-400" />
        Prime Video
      </span>
    )
  }

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full font-semibold border bg-slate-700/50 text-slate-300 border-slate-500/40 ${sizeClass}`}
    >
      Otra
    </span>
  )
}

export function VibeBadge({ vibe }: { vibe: Vibe }) {
  const meta = VIBE_META[vibe]
  return (
    <span className={`inline-flex items-center rounded-full text-[11px] font-medium px-2 py-0.5 border ${meta.color}`}>
      {meta.label}
    </span>
  )
}
