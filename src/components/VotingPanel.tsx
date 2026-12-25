import { useMemo, useState } from 'react'
import {
  Check,
  Crown,
  Eye,
  EyeOff,
  Flame,
  Minus,
  Plus,
  RotateCcw,
  Shuffle,
  Trophy,
  UserCheck,
  Users,
} from 'lucide-react'
import type { Nomination } from '../types'
import { PlatformBadge, VibeBadge } from './PlatformBadge'
import { playWinFanfare } from '../utils/sound'

interface VotingPanelProps {
  movies: Nomination[]
  friends: string[]
  muted: boolean
  onChangeVote: (movieId: string, delta: number) => void
  onSetVotesBatch: (voteMap: Record<string, number>) => void
  onResetVotes: () => void
  onTieBreakInRoulette: (tiedMovieIds: string[]) => void
  onConfirmWinner: (movie: Nomination) => void
  onGoToOptions: () => void
}

export function VotingPanel({
  movies,
  friends,
  muted,
  onChangeVote,
  onSetVotesBatch,
  onResetVotes,
  onTieBreakInRoulette,
  onConfirmWinner,
  onGoToOptions,
}: VotingPanelProps) {
  const [mode, setMode] = useState<'quick' | 'secret'>('quick')
  const [maxVotesPerFriend, setMaxVotesPerFriend] = useState<number>(2)

  // Secret pass-the-phone state
  const [currentVoter, setCurrentVoter] = useState<string>(friends[0] || 'Amigo 1')
  const [customVoter, setCustomVoter] = useState('')
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [ballots, setBallots] = useState<Record<string, string[]>>({})
  const [revealed, setRevealed] = useState(false)

  const sortedMovies = useMemo(() => {
    return [...movies].sort((a, b) => b.votes - a.votes)
  }, [movies])

  const totalVotes = useMemo(() => movies.reduce((acc, m) => acc + m.votes, 0), [movies])
  const maxVotes = sortedMovies[0]?.votes ?? 0
  const leaders = useMemo(
    () => (maxVotes > 0 ? sortedMovies.filter((m) => m.votes === maxVotes) : []),
    [sortedMovies, maxVotes]
  )
  const isTie = leaders.length > 1

  const toggleSecretPick = (id: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id)
      if (prev.length >= maxVotesPerFriend) return prev
      return [...prev, id]
    })
  }

  const submitBallot = () => {
    const voterName = (customVoter.trim() || currentVoter).trim()
    if (!voterName || selectedIds.length === 0) return

    const updated = { ...ballots, [voterName]: selectedIds }
    setBallots(updated)
    setSelectedIds([])
    setCustomVoter('')

    // Auto-select next friend who hasn't voted yet
    const nextFriend = friends.find((f) => !updated[f])
    if (nextFriend) setCurrentVoter(nextFriend)
  }

  const revealSecretResults = () => {
    const tally: Record<string, number> = {}
    movies.forEach((m) => {
      tally[m.id] = 0
    })
    Object.values(ballots).forEach((picks) => {
      picks.forEach((id) => {
        if (tally[id] !== undefined) tally[id] += 1
      })
    })
    onSetVotesBatch(tally)
    setRevealed(true)
    playWinFanfare(muted)
  }

  const resetAllVoting = () => {
    onResetVotes()
    setBallots({})
    setSelectedIds([])
    setRevealed(false)
  }

  if (movies.length < 2) {
    return (
      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-8 text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-300">
          <Users className="h-6 w-6" />
        </div>
        <h3 className="text-lg font-bold text-white">Agrega al menos 2 películas</h3>
        <p className="mt-1 text-sm text-slate-400">
          Necesitas al menos 2 opciones para abrir la votación del grupo.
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

  const votersCount = Object.keys(ballots).length

  return (
    <div className="space-y-5">
      {/* Mode selector bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900/60 p-3">
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setMode('quick')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition ${
              mode === 'quick'
                ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/40'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Eye className="h-3.5 w-3.5" />
            Voto rápido en vivo
          </button>
          <button
            onClick={() => {
              setMode('secret')
              setRevealed(false)
            }}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition ${
              mode === 'secret'
                ? 'bg-violet-500/20 text-violet-200 border border-violet-400/40'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <EyeOff className="h-3.5 w-3.5" />
            Voto secreto (pasar celular)
          </button>
        </div>

        <button
          onClick={resetAllVoting}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-700"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reiniciar votos
        </button>
      </div>

      {/* SECRET PASS-THE-PHONE MODE */}
      {mode === 'secret' && !revealed ? (
        <div className="space-y-4 rounded-2xl border border-violet-500/30 bg-slate-900/70 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-white">Turno de voto secreto</h3>
              <p className="text-xs text-slate-400">
                Cada amigo elige hasta {maxVotesPerFriend} película{maxVotesPerFriend > 1 ? 's' : ''} sin ver
                cómo van los demás.
              </p>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-slate-300">
              <span>Votos por persona:</span>
              {[1, 2, 3].map((n) => (
                <button
                  key={n}
                  onClick={() => {
                    setMaxVotesPerFriend(n)
                    setSelectedIds((prev) => prev.slice(0, n))
                  }}
                  className={`h-7 w-7 rounded-lg font-bold transition ${
                    maxVotesPerFriend === n
                      ? 'bg-violet-500 text-white'
                      : 'bg-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>

          {/* Friend picker */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-300">¿Quién está votando?</label>
            <div className="flex flex-wrap gap-2">
              {friends.map((f) => {
                const alreadyVoted = Boolean(ballots[f])
                const active = currentVoter === f && !customVoter
                return (
                  <button
                    key={f}
                    onClick={() => {
                      setCurrentVoter(f)
                      setCustomVoter('')
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold border transition ${
                      active
                        ? 'border-violet-400 bg-violet-500/25 text-violet-100'
                        : alreadyVoted
                          ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                          : 'border-slate-700 bg-slate-800/80 text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    {alreadyVoted && <Check className="h-3 w-3" />}
                    {f}
                  </button>
                )
              })}
              <input
                type="text"
                value={customVoter}
                onChange={(e) => setCustomVoter(e.target.value)}
                placeholder="Otro nombre..."
                className="w-32 rounded-full border border-slate-700 bg-slate-950/70 px-3 py-1 text-xs text-white placeholder:text-slate-500 focus:border-violet-400 focus:outline-none"
              />
            </div>
          </div>

          {/* Movie checkboxes */}
          <div className="grid gap-2.5 sm:grid-cols-2">
            {movies.map((m) => {
              const checked = selectedIds.includes(m.id)
              const disabled = !checked && selectedIds.length >= maxVotesPerFriend
              return (
                <button
                  key={m.id}
                  onClick={() => toggleSecretPick(m.id)}
                  disabled={disabled}
                  className={`flex items-start justify-between gap-3 rounded-xl border p-3 text-left transition ${
                    checked
                      ? 'border-violet-400 bg-violet-500/20 shadow-sm shadow-violet-500/20'
                      : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                  } disabled:opacity-40`}
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-sm text-white truncate">{m.title}</p>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                      <PlatformBadge platform={m.platform} size="xs" />
                      <span className="text-[11px] text-slate-400">por {m.proposedBy}</span>
                    </div>
                  </div>
                  <div
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                      checked ? 'border-violet-400 bg-violet-500 text-white' : 'border-slate-600'
                    }`}
                  >
                    {checked && <Check className="h-3.5 w-3.5" />}
                  </div>
                </button>
              )
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800">
            <button
              onClick={submitBallot}
              disabled={selectedIds.length === 0}
              className="inline-flex items-center gap-2 rounded-xl bg-violet-500 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-violet-400 disabled:opacity-40"
            >
              <UserCheck className="h-4 w-4" />
              Guardar voto de {customVoter.trim() || currentVoter} ({selectedIds.length}/{maxVotesPerFriend})
            </button>

            {votersCount > 0 && (
              <button
                onClick={revealSecretResults}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-emerald-400 px-4 py-2.5 text-sm font-bold text-slate-950 shadow-lg shadow-cyan-500/20 hover:brightness-110"
              >
                <Trophy className="h-4 w-4" />
                Revelar resultados ({votersCount} {votersCount === 1 ? 'voto' : 'votos'})
              </button>
            )}
          </div>
        </div>
      ) : (
        /* LEADERBOARD & LIVE VOTING */
        <div className="space-y-4">
          {/* Tie or Winner Banner */}
          {maxVotes > 0 && (
            <div
              className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4 ${
                isTie
                  ? 'border-amber-400/40 bg-amber-500/10'
                  : 'border-emerald-400/40 bg-emerald-500/10'
              }`}
            >
              <div className="flex items-center gap-3">
                {isTie ? (
                  <Flame className="h-6 w-6 text-amber-400 shrink-0" />
                ) : (
                  <Crown className="h-6 w-6 text-emerald-400 shrink-0" />
                )}
                <div>
                  <p className="text-sm font-bold text-white">
                    {isTie
                      ? `¡Empate en 1er lugar entre ${leaders.length} películas (${maxVotes} votos c/u)!`
                      : `Va ganando: ${leaders[0].title} (${maxVotes} ${maxVotes === 1 ? 'voto' : 'votos'})`}
                  </p>
                  <p className="text-xs text-slate-300">
                    {isTie
                      ? leaders.map((l) => l.title).join(' vs ')
                      : `Propuesta por ${leaders[0].proposedBy}`}
                  </p>
                </div>
              </div>

              {isTie ? (
                <button
                  onClick={() => onTieBreakInRoulette(leaders.map((l) => l.id))}
                  className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-slate-950 transition hover:bg-amber-300"
                >
                  <Shuffle className="h-4 w-4" />
                  Desempatar en la Ruleta
                </button>
              ) : (
                <button
                  onClick={() => {
                    playWinFanfare(muted)
                    onConfirmWinner(leaders[0])
                  }}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-400 px-4 py-2 text-xs font-bold text-slate-950 transition hover:bg-emerald-300"
                >
                  <Trophy className="h-4 w-4" />
                  Confirmar ganadora
                </button>
              )}
            </div>
          )}

          {/* Ranked list */}
          <div className="space-y-2.5">
            {sortedMovies.map((m, idx) => {
              const pct = totalVotes > 0 ? Math.round((m.votes / totalVotes) * 100) : 0
              const isLeader = maxVotes > 0 && m.votes === maxVotes
              return (
                <div
                  key={m.id}
                  className={`relative overflow-hidden rounded-2xl border p-4 transition ${
                    isLeader
                      ? 'border-cyan-400/50 bg-slate-900/90 shadow-md shadow-cyan-500/10'
                      : 'border-slate-800 bg-slate-900/60'
                  }`}
                >
                  {/* Animated progress fill */}
                  <div
                    className={`pointer-events-none absolute inset-y-0 left-0 transition-all duration-500 ${
                      isLeader ? 'bg-cyan-500/15' : 'bg-slate-700/15'
                    }`}
                    style={{ width: `${pct}%` }}
                  />

                  <div className="relative flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <div
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-bold ${
                          idx === 0 && maxVotes > 0
                            ? 'bg-amber-400/20 text-amber-300 border border-amber-400/40'
                            : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        #{idx + 1}
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="truncate font-bold text-white">{m.title}</h4>
                          <PlatformBadge platform={m.platform} size="xs" />
                          <VibeBadge vibe={m.vibe} />
                        </div>
                        <p className="mt-0.5 text-xs text-slate-400">
                          Propuesta por <span className="text-slate-200">{m.proposedBy}</span>
                          {totalVotes > 0 && ` · ${pct}%`}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        onClick={() => onChangeVote(m.id, -1)}
                        disabled={m.votes <= 0}
                        aria-label="Restar voto"
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700 bg-slate-800 text-slate-300 transition hover:bg-slate-700 disabled:opacity-30"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-8 text-center font-display text-lg font-bold text-white">
                        {m.votes}
                      </span>
                      <button
                        onClick={() => onChangeVote(m.id, 1)}
                        aria-label="Sumar voto"
                        className="flex h-8 w-8 items-center justify-center rounded-lg bg-cyan-500 text-slate-950 transition hover:bg-cyan-400 active:scale-95"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
