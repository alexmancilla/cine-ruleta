import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Flame, RotateCcw, Shuffle, Skull, Sparkles, Trophy } from 'lucide-react'
import type { Nomination } from '../types'
import { PlatformBadge } from './PlatformBadge'
import { playEliminate, playTick, playWinFanfare } from '../utils/sound'

interface RouletteWheelProps {
  movies: Nomination[]
  muted: boolean
  isTieBreaker?: boolean
  onClearTieBreaker?: () => void
  onWinner: (movie: Nomination) => void
  onGoToOptions: () => void
}

const SLICE_PALETTE = [
  { bg: '#0ea5e9', accent: '#38bdf8' }, // cyan
  { bg: '#6366f1', accent: '#818cf8' }, // indigo
  { bg: '#d946ef', accent: '#e879f9' }, // fuchsia
  { bg: '#f59e0b', accent: '#fbbf24' }, // amber
  { bg: '#10b981', accent: '#34d399' }, // emerald
  { bg: '#ec4899', accent: '#f472b6' }, // pink
  { bg: '#3b82f6', accent: '#60a5fa' }, // blue
  { bg: '#8b5cf6', accent: '#a78bfa' }, // violet
]

export function RouletteWheel({
  movies,
  muted,
  isTieBreaker = false,
  onClearTieBreaker,
  onWinner,
  onGoToOptions,
}: RouletteWheelProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const [rotation, setRotation] = useState(0)
  const rotationRef = useRef(0)
  const [isSpinning, setIsSpinning] = useState(false)
  const [eliminationMode, setEliminationMode] = useState(false)
  const [eliminatedIds, setEliminatedIds] = useState<string[]>([])
  const [lastEliminated, setLastEliminated] = useState<Nomination | null>(null)
  const [pointerKick, setPointerKick] = useState(false)
  const animFrameRef = useRef<number | null>(null)

  // Reset eliminated list if underlying movies change significantly
  useEffect(() => {
    setEliminatedIds((prev) => prev.filter((id) => movies.some((m) => m.id === id)))
  }, [movies])

  const activeMovies = useMemo(() => {
    if (!eliminationMode) return movies
    return movies.filter((m) => !eliminatedIds.includes(m.id))
  }, [movies, eliminationMode, eliminatedIds])

  const drawWheel = useCallback(
    (currentRot: number) => {
      const canvas = canvasRef.current
      if (!canvas) return
      const ctx = canvas.getContext('2d')
      if (!ctx) return

      const dpr = window.devicePixelRatio || 1
      const size = 380
      if (canvas.width !== size * dpr || canvas.height !== size * dpr) {
        canvas.width = size * dpr
        canvas.height = size * dpr
      }
      ctx.save()
      ctx.scale(dpr, dpr)
      ctx.clearRect(0, 0, size, size)

      const cx = size / 2
      const cy = size / 2
      const outerRadius = size / 2 - 14
      const wheelRadius = outerRadius - 10

      // Outer glowing bezel
      ctx.beginPath()
      ctx.arc(cx, cy, outerRadius, 0, Math.PI * 2)
      ctx.fillStyle = '#0f172a'
      ctx.fill()
      ctx.lineWidth = 3
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.5)'
      ctx.stroke()

      // Rim LEDs
      const ledCount = 24
      for (let i = 0; i < ledCount; i++) {
        const angle = (i / ledCount) * Math.PI * 2
        const lx = cx + Math.cos(angle) * (outerRadius - 5)
        const ly = cy + Math.sin(angle) * (outerRadius - 5)
        const active = Math.floor(currentRot * 6 + i) % 2 === 0
        ctx.beginPath()
        ctx.arc(lx, ly, 2.3, 0, Math.PI * 2)
        ctx.fillStyle = active ? '#38bdf8' : 'rgba(148, 163, 184, 0.35)'
        ctx.fill()
      }

      if (activeMovies.length === 0) {
        ctx.beginPath()
        ctx.arc(cx, cy, wheelRadius, 0, Math.PI * 2)
        ctx.fillStyle = '#1e293b'
        ctx.fill()
        ctx.restore()
        return
      }

      const sliceAngle = (Math.PI * 2) / activeMovies.length

      activeMovies.forEach((movie, i) => {
        const startAngle = currentRot + i * sliceAngle
        const endAngle = startAngle + sliceAngle
        const color = SLICE_PALETTE[i % SLICE_PALETTE.length]

        // Slice fill with subtle radial gradient
        const grad = ctx.createRadialGradient(cx, cy, 18, cx, cy, wheelRadius)
        grad.addColorStop(0, '#0f172a')
        grad.addColorStop(0.28, color.bg)
        grad.addColorStop(1, color.bg)

        ctx.beginPath()
        ctx.moveTo(cx, cy)
        ctx.arc(cx, cy, wheelRadius, startAngle, endAngle)
        ctx.closePath()
        ctx.fillStyle = grad
        ctx.fill()

        ctx.lineWidth = 1.5
        ctx.strokeStyle = 'rgba(7, 11, 20, 0.8)'
        ctx.stroke()

        // Movie title text along slice radius
        ctx.save()
        ctx.translate(cx, cy)
        ctx.rotate(startAngle + sliceAngle / 2)
        ctx.textAlign = 'right'
        ctx.textBaseline = 'middle'
        ctx.fillStyle = '#ffffff'
        ctx.shadowColor = 'rgba(0,0,0,0.65)'
        ctx.shadowBlur = 4

        const maxChars = activeMovies.length > 8 ? 14 : activeMovies.length > 5 ? 18 : 21
        const label =
          movie.title.length > maxChars ? `${movie.title.slice(0, maxChars - 1)}…` : movie.title
        const fontSize = activeMovies.length > 9 ? 11 : activeMovies.length > 6 ? 12.5 : 14
        ctx.font = `700 ${fontSize}px "Space Grotesk", system-ui, sans-serif`
        ctx.fillText(label, wheelRadius - 16, -6)

        // Small proposer subtitle
        ctx.font = `500 10px Inter, system-ui, sans-serif`
        ctx.fillStyle = 'rgba(255,255,255,0.85)'
        const platformShort = movie.platform === 'disney' ? 'D+' : movie.platform === 'prime' ? 'Prime' : 'Otra'
        ctx.fillText(`${movie.proposedBy} · ${platformShort}`, wheelRadius - 16, 9)
        ctx.restore()
      })

      // Center metallic hub
      ctx.beginPath()
      ctx.arc(cx, cy, 30, 0, Math.PI * 2)
      const hubGrad = ctx.createRadialGradient(cx - 5, cy - 5, 4, cx, cy, 30)
      hubGrad.addColorStop(0, '#334155')
      hubGrad.addColorStop(1, '#0b1120')
      ctx.fillStyle = hubGrad
      ctx.fill()
      ctx.lineWidth = 3
      ctx.strokeStyle = '#38bdf8'
      ctx.stroke()

      ctx.fillStyle = '#e0f2fe'
      ctx.font = '700 11px "Space Grotesk", sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText('GIRAR', cx, cy)

      ctx.restore()
    },
    [activeMovies]
  )

  useEffect(() => {
    drawWheel(rotation)
  }, [drawWheel, rotation])

  useEffect(() => {
    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current)
    }
  }, [])

  const getSliceIndexAtTop = (rot: number, count: number) => {
    const sliceAngle = (Math.PI * 2) / count
    // Top pointer sits at -Math.PI / 2 (or 3*PI/2). Find relative angle inside [0, 2PI).
    const pointerAngle = (-Math.PI / 2 - rot) % (Math.PI * 2)
    const normalized = (pointerAngle + Math.PI * 2) % (Math.PI * 2)
    return Math.floor(normalized / sliceAngle) % count
  }

  const spin = () => {
    if (isSpinning || activeMovies.length < 2) return
    setIsSpinning(true)
    setLastEliminated(null)

    const count = activeMovies.length
    const startRot = rotationRef.current
    const extraSpins = 6 + Math.random() * 3 // 6 to 9 full turns
    const randomOffset = Math.random() * Math.PI * 2
    const targetRot = startRot + extraSpins * Math.PI * 2 + randomOffset
    const duration = 4600 + Math.random() * 700
    const startTime = performance.now()
    let lastSliceIdx = getSliceIndexAtTop(startRot, count)

    const tick = (now: number) => {
      const elapsed = now - startTime
      const progress = Math.min(elapsed / duration, 1)
      // Smooth cubic/quartic ease-out
      const eased = 1 - Math.pow(1 - progress, 3.6)
      const currentRot = startRot + (targetRot - startRot) * eased
      rotationRef.current = currentRot
      setRotation(currentRot)

      const sliceIdx = getSliceIndexAtTop(currentRot, count)
      if (sliceIdx !== lastSliceIdx) {
        lastSliceIdx = sliceIdx
        playTick(muted)
        setPointerKick(true)
        setTimeout(() => setPointerKick(false), 60)
      }

      if (progress < 1) {
        animFrameRef.current = requestAnimationFrame(tick)
      } else {
        setIsSpinning(false)
        const landedMovie = activeMovies[getSliceIndexAtTop(currentRot, count)]
        if (!landedMovie) return

        if (eliminationMode) {
          const remaining = activeMovies.filter((m) => m.id !== landedMovie.id)
          setEliminatedIds((prev) => [...prev, landedMovie.id])
          setLastEliminated(landedMovie)
          if (remaining.length === 1) {
            playWinFanfare(muted)
            setTimeout(() => onWinner(remaining[0]), 450)
          } else {
            playEliminate(muted)
          }
        } else {
          playWinFanfare(muted)
          onWinner(landedMovie)
        }
      }
    }

    animFrameRef.current = requestAnimationFrame(tick)
  }

  const resetEliminations = () => {
    setEliminatedIds([])
    setLastEliminated(null)
  }

  if (movies.length < 2) {
    return (
      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-8 text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-300">
          <Shuffle className="h-6 w-6" />
        </div>
        <h3 className="text-lg font-bold text-white">Agrega al menos 2 películas</h3>
        <p className="mt-1 text-sm text-slate-400">
          Necesitas mínimo 2 opciones activas en el filtro actual para girar la ruleta.
        </p>
        <button
          onClick={onGoToOptions}
          className="mt-4 inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400"
        >
          Ir a Opciones
        </button>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      {isTieBreaker && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-400/40 bg-amber-500/10 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <Flame className="h-5 w-5 text-amber-400" />
            <div>
              <p className="text-sm font-bold text-amber-200">Modo Desempate de Votación</p>
              <p className="text-xs text-amber-200/80">
                Solo están girando las {movies.length} películas empatadas en 1er lugar.
              </p>
            </div>
          </div>
          {onClearTieBreaker && (
            <button
              onClick={onClearTieBreaker}
              className="rounded-lg border border-amber-400/40 bg-amber-500/15 px-3 py-1.5 text-xs font-semibold text-amber-100 hover:bg-amber-500/25"
            >
              Usar todas las pelis
            </button>
          )}
        </div>
      )}

      {/* Mode toggle bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900/60 p-3">
        <div className="flex gap-2">
          <button
            onClick={() => {
              setEliminationMode(false)
              setEliminatedIds([])
              setLastEliminated(null)
            }}
            disabled={isSpinning}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition ${
              !eliminationMode
                ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/40'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Trophy className="h-3.5 w-3.5" />
            Clásica (1 giro gana)
          </button>
          <button
            onClick={() => {
              setEliminationMode(true)
              setEliminatedIds([])
              setLastEliminated(null)
            }}
            disabled={isSpinning}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition ${
              eliminationMode
                ? 'bg-rose-500/20 text-rose-200 border border-rose-400/40'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Skull className="h-3.5 w-3.5" />
            Muerte Súbita (Eliminación)
          </button>
        </div>

        {eliminationMode && eliminatedIds.length > 0 && (
          <button
            onClick={resetEliminations}
            disabled={isSpinning}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-700"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reiniciar rondas
          </button>
        )}
      </div>

      {/* Main wheel stage */}
      <div className="grid gap-6 lg:grid-cols-[1fr_300px] lg:items-center">
        <div className="flex flex-col items-center justify-center rounded-3xl border border-slate-800/80 bg-slate-900/50 p-5 sm:p-8">
          <div className="relative flex items-center justify-center">
            {/* Top pointer */}
            <div
              className={`pointer-events-none absolute -top-2.5 z-20 transition-transform duration-75 ${
                pointerKick ? '-rotate-12 scale-105' : 'rotate-0'
              }`}
            >
              <svg width="34" height="38" viewBox="0 0 34 38" fill="none">
                <path
                  d="M17 36L3 8C1.5 5 3.6 1 7 1H27C30.4 1 32.5 5 31 8L17 36Z"
                  fill="#f59e0b"
                  stroke="#070b14"
                  strokeWidth="3"
                />
                <circle cx="17" cy="11" r="4" fill="#fef3c7" />
              </svg>
            </div>

            <canvas
              ref={canvasRef}
              onClick={spin}
              style={{ width: 'min(360px, 82vw)', height: 'min(360px, 82vw)' }}
              className={`cursor-pointer select-none drop-shadow-[0_0_32px_rgba(14,165,233,0.22)] transition-transform ${
                isSpinning ? 'cursor-wait' : 'hover:scale-[1.01]'
              }`}
            />
          </div>

          {lastEliminated && eliminationMode && activeMovies.length > 1 && (
            <div className="mt-4 flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2 text-xs text-rose-200">
              <Skull className="h-4 w-4 shrink-0 text-rose-400" />
              <span>
                Eliminada: <strong className="text-white">{lastEliminated.title}</strong> — quedan{' '}
                {activeMovies.length} en pie.
              </span>
            </div>
          )}

          <button
            onClick={spin}
            disabled={isSpinning || activeMovies.length < 2}
            className="mt-6 inline-flex w-full max-w-xs items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-500 via-sky-500 to-indigo-500 px-6 py-3.5 text-base font-bold text-slate-950 shadow-lg shadow-cyan-500/25 transition hover:brightness-110 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Sparkles className="h-5 w-5" />
            {isSpinning
              ? 'Girando...'
              : eliminationMode
                ? `Eliminar una (${activeMovies.length} vivas)`
                : '¡Girar Ruleta!'}
          </button>
        </div>

        {/* Active slices sidebar */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-bold text-white">En la ruleta ({activeMovies.length})</h3>
            {eliminationMode && (
              <span className="text-[11px] text-rose-300">Última en pie gana</span>
            )}
          </div>
          <ul className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
            {movies.map((m, idx) => {
              const isEliminated = eliminationMode && eliminatedIds.includes(m.id)
              const dotColor = SLICE_PALETTE[idx % SLICE_PALETTE.length].bg
              return (
                <li
                  key={m.id}
                  className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs transition ${
                    isEliminated
                      ? 'border-slate-800/60 bg-slate-950/40 opacity-45 line-through'
                      : 'border-slate-800 bg-slate-950/60'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: isEliminated ? '#475569' : dotColor }}
                    />
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-slate-100">{m.title}</p>
                      <p className="text-[11px] text-slate-400">{m.proposedBy}</p>
                    </div>
                  </div>
                  <PlatformBadge platform={m.platform} size="xs" />
                </li>
              )
            })}
          </ul>
        </div>
      </div>
    </div>
  )
}
