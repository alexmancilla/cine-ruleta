import { useEffect } from 'react'
import confetti from 'canvas-confetti'
import { CheckCircle2, Clock, Sparkles, Trophy, X } from 'lucide-react'
import type { Nomination } from '../types'
import { PlatformBadge, VibeBadge } from './PlatformBadge'

interface WinnerModalProps {
  movie: Nomination | null
  decidedBy: 'ruleta' | 'votacion'
  onClose: () => void
  onMarkWatched: (movie: Nomination) => void
}

export function WinnerModal({ movie, decidedBy, onClose, onMarkWatched }: WinnerModalProps) {
  useEffect(() => {
    if (!movie) return
    confetti({
      particleCount: 95,
      spread: 75,
      origin: { y: 0.55 },
      colors: ['#38bdf8', '#818cf8', '#f59e0b', '#34d399', '#e879f9'],
    })
  }, [movie])

  if (!movie) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-md">
      <div className="relative w-full max-w-md overflow-hidden rounded-3xl border border-cyan-400/40 bg-slate-900 p-6 shadow-2xl shadow-cyan-500/20">
        <button
          onClick={onClose}
          aria-label="Cerrar"
          className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex flex-col items-center text-center">
          <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950 shadow-lg shadow-amber-500/30">
            <Trophy className="h-7 w-7" />
          </div>

          <span className="inline-flex items-center gap-1 rounded-full bg-cyan-500/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-cyan-300">
            <Sparkles className="h-3 w-3" />
            Elegida por {decidedBy === 'ruleta' ? 'la Ruleta' : 'Votación'}
          </span>

          <h2 className="mt-3 font-display text-2xl font-bold text-white leading-tight">
            {movie.title}
          </h2>

          <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
            <PlatformBadge platform={movie.platform} />
            <VibeBadge vibe={movie.vibe} />
            {movie.runtime && (
              <span className="inline-flex items-center gap-1 text-xs text-slate-400">
                <Clock className="h-3.5 w-3.5" />
                {movie.runtime}
              </span>
            )}
          </div>

          {movie.pitch && (
            <p className="mt-3 text-sm text-slate-300 leading-relaxed">{movie.pitch}</p>
          )}

          <p className="mt-3 text-xs text-slate-400">
            Propuesta por <strong className="text-cyan-300">{movie.proposedBy}</strong>
          </p>

          <div className="mt-6 grid w-full grid-cols-2 gap-2.5">
            <button
              onClick={onClose}
              className="rounded-xl border border-slate-700 bg-slate-800 py-2.5 text-sm font-semibold text-slate-200 transition hover:bg-slate-700"
            >
              Seguir eligiendo
            </button>
            <button
              onClick={() => onMarkWatched(movie)}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-400 py-2.5 text-sm font-bold text-slate-950 transition hover:brightness-110"
            >
              <CheckCircle2 className="h-4 w-4" />
              ¡A verla!
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
