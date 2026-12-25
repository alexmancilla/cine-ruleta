import { useEffect, useMemo, useState } from 'react'
import {
  Check,
  Clapperboard,
  Disc3,
  History,
  ListPlus,
  Share2,
  Trash2,
  Vote,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react'
import { DEFAULT_FRIENDS, INITIAL_NOMINATIONS } from './data/catalog'
import type { AppTab, Nomination, PlatformFilter, WatchedMovie } from './types'
import { NominationsPanel } from './components/NominationsPanel'
import { RouletteWheel } from './components/RouletteWheel'
import { VotingPanel } from './components/VotingPanel'
import { WinnerModal } from './components/WinnerModal'
import { PlatformBadge } from './components/PlatformBadge'
import { decodeNominationsFromHash, encodeNominationsToHash } from './utils/share'

const STORAGE_NOMINATIONS = 'cineruleta_nominations_v1'
const STORAGE_FRIENDS = 'cineruleta_friends_v1'
const STORAGE_WATCHED = 'cineruleta_watched_v1'

function loadInitialNominations(): Nomination[] {
  if (typeof window !== 'undefined' && window.location.hash) {
    const shared = decodeNominationsFromHash(window.location.hash)
    if (shared && shared.length > 0) return shared
  }
  try {
    const raw = localStorage.getItem(STORAGE_NOMINATIONS)
    if (raw) {
      const parsed = JSON.parse(raw) as Nomination[]
      if (Array.isArray(parsed)) return parsed
    }
  } catch {
    // ignore
  }
  return INITIAL_NOMINATIONS
}

function loadInitialFriends(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_FRIENDS)
    if (raw) {
      const parsed = JSON.parse(raw) as string[]
      if (Array.isArray(parsed) && parsed.length > 0) return parsed
    }
  } catch {
    // ignore
  }
  return DEFAULT_FRIENDS
}

function loadInitialWatched(): WatchedMovie[] {
  try {
    const raw = localStorage.getItem(STORAGE_WATCHED)
    if (raw) {
      const parsed = JSON.parse(raw) as WatchedMovie[]
      if (Array.isArray(parsed)) return parsed
    }
  } catch {
    // ignore
  }
  return []
}

export function App() {
  const [tab, setTab] = useState<AppTab>('options')
  const [platformFilter, setPlatformFilter] = useState<PlatformFilter>('all')
  const [nominations, setNominations] = useState<Nomination[]>(loadInitialNominations)
  const [friends, setFriends] = useState<string[]>(loadInitialFriends)
  const [watched, setWatched] = useState<WatchedMovie[]>(loadInitialWatched)

  const [muted, setMuted] = useState(false)
  const [copiedShare, setCopiedShare] = useState(false)
  const [showHistory, setShowHistory] = useState(false)
  const [tieBreakerIds, setTieBreakerIds] = useState<string[] | null>(null)
  const [winnerState, setWinnerState] = useState<{
    movie: Nomination
    decidedBy: 'ruleta' | 'votacion'
  } | null>(null)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_NOMINATIONS, JSON.stringify(nominations))
    } catch {
      // ignore
    }
  }, [nominations])

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_FRIENDS, JSON.stringify(friends))
    } catch {
      // ignore
    }
  }, [friends])

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_WATCHED, JSON.stringify(watched))
    } catch {
      // ignore
    }
  }, [watched])

  const filteredNominations = useMemo(() => {
    if (platformFilter === 'all') return nominations
    return nominations.filter((n) => n.platform === platformFilter)
  }, [nominations, platformFilter])

  const rouletteMovies = useMemo(() => {
    if (tieBreakerIds && tieBreakerIds.length > 0) {
      const subset = filteredNominations.filter((n) => tieBreakerIds.includes(n.id))
      if (subset.length >= 2) return subset
    }
    return filteredNominations
  }, [filteredNominations, tieBreakerIds])

  const handleAddNomination = (nom: Omit<Nomination, 'id' | 'votes'>) => {
    const newNom: Nomination = {
      ...nom,
      id: `nom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      votes: 0,
    }
    setNominations((prev) => [...prev, newNom])
  }

  const handleRemoveNomination = (id: string) => {
    setNominations((prev) => prev.filter((n) => n.id !== id))
    setTieBreakerIds((prev) => (prev ? prev.filter((x) => x !== id) : null))
  }

  const handleClearAll = () => {
    setNominations([])
    setTieBreakerIds(null)
  }

  const handleAddFriend = (name: string) => {
    setFriends((prev) => (prev.includes(name) ? prev : [...prev, name]))
  }

  const handleRemoveFriend = (name: string) => {
    setFriends((prev) => {
      if (prev.length <= 1) return prev
      return prev.filter((f) => f !== name)
    })
  }

  const handleChangeVote = (movieId: string, delta: number) => {
    setNominations((prev) =>
      prev.map((m) => (m.id === movieId ? { ...m, votes: Math.max(0, m.votes + delta) } : m))
    )
  }

  const handleSetVotesBatch = (voteMap: Record<string, number>) => {
    setNominations((prev) =>
      prev.map((m) => (voteMap[m.id] !== undefined ? { ...m, votes: voteMap[m.id] } : m))
    )
  }

  const handleResetVotes = () => {
    setNominations((prev) => prev.map((m) => ({ ...m, votes: 0 })))
  }

  const handleTieBreakInRoulette = (tiedIds: string[]) => {
    setTieBreakerIds(tiedIds)
    setTab('roulette')
  }

  const handleMarkWatched = (movie: Nomination) => {
    const entry: WatchedMovie = {
      id: `w-${Date.now()}`,
      title: movie.title,
      platform: movie.platform,
      proposedBy: movie.proposedBy,
      watchedAt: new Date().toLocaleDateString('es-MX', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      }),
      decidedBy: winnerState?.decidedBy || 'ruleta',
    }
    setWatched((prev) => [entry, ...prev])
    setNominations((prev) => prev.filter((n) => n.id !== movie.id))
    setTieBreakerIds(null)
    setWinnerState(null)
  }

  const handleShareList = async () => {
    if (nominations.length === 0) return
    const encoded = encodeNominationsToHash(nominations)
    const url = `${window.location.origin}${window.location.pathname}#lista=${encoded}`
    try {
      await navigator.clipboard.writeText(url)
      setCopiedShare(true)
      setTimeout(() => setCopiedShare(false), 2200)
    } catch {
      window.location.hash = `lista=${encoded}`
      setCopiedShare(true)
      setTimeout(() => setCopiedShare(false), 2200)
    }
  }

  return (
    <div className="min-h-screen pb-16">
      {/* Sticky Header */}
      <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#070b14]/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 to-indigo-500 text-slate-950 shadow-md shadow-cyan-500/25">
              <Clapperboard className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-display text-lg font-bold leading-none text-white">CineRuleta</h1>
              <p className="mt-0.5 text-[11px] text-slate-400">
                Disney+ & Prime · Noche de Sci-Fi y Acción
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={handleShareList}
              disabled={nominations.length === 0}
              title="Copiar enlace con la lista actual"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-200 transition hover:border-cyan-500/40 hover:text-cyan-200 disabled:opacity-40"
            >
              {copiedShare ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                  <span className="hidden sm:inline text-emerald-300">¡Link copiado!</span>
                </>
              ) : (
                <>
                  <Share2 className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Compartir</span>
                </>
              )}
            </button>

            <button
              onClick={() => setShowHistory(true)}
              title="Historial de películas vistas"
              className="relative inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-200 transition hover:border-slate-700"
            >
              <History className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Vistas</span>
              {watched.length > 0 && (
                <span className="rounded-full bg-cyan-500/20 px-1.5 text-[10px] font-bold text-cyan-300">
                  {watched.length}
                </span>
              )}
            </button>

            <button
              onClick={() => setMuted((m) => !m)}
              title={muted ? 'Activar sonido' : 'Silenciar'}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-800 bg-slate-900 text-slate-300 transition hover:border-slate-700 hover:text-white"
            >
              {muted ? <VolumeX className="h-4 w-4 text-slate-500" /> : <Volume2 className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-5xl px-4 pt-6">
        {/* Top Navigation Tabs + Platform Filter */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <nav className="grid grid-cols-3 gap-1.5 rounded-2xl border border-slate-800 bg-slate-900/80 p-1.5 w-full sm:w-auto">
            <button
              onClick={() => setTab('options')}
              className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-bold transition ${
                tab === 'options'
                  ? 'bg-cyan-500 text-slate-950 shadow-sm'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <ListPlus className="h-4 w-4" />
              Opciones ({filteredNominations.length})
            </button>
            <button
              onClick={() => setTab('roulette')}
              className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-bold transition ${
                tab === 'roulette'
                  ? 'bg-cyan-500 text-slate-950 shadow-sm'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Disc3 className="h-4 w-4" />
              Ruleta
            </button>
            <button
              onClick={() => setTab('voting')}
              className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-bold transition ${
                tab === 'voting'
                  ? 'bg-cyan-500 text-slate-950 shadow-sm'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Vote className="h-4 w-4" />
              Votación
            </button>
          </nav>

          {/* Platform filter */}
          <div className="flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900/70 p-1 text-xs">
            <span className="px-2 text-slate-400 font-medium hidden sm:inline">Plataforma:</span>
            {(
              [
                { id: 'all', label: 'Todas' },
                { id: 'disney', label: 'Disney+' },
                { id: 'prime', label: 'Prime Video' },
              ] as const
            ).map((p) => (
              <button
                key={p.id}
                onClick={() => {
                  setPlatformFilter(p.id)
                  setTieBreakerIds(null)
                }}
                className={`rounded-lg px-2.5 py-1.5 font-semibold transition ${
                  platformFilter === p.id
                    ? 'bg-slate-700 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* Active View */}
        {tab === 'options' && (
          <NominationsPanel
            nominations={filteredNominations}
            friends={friends}
            onAddNomination={handleAddNomination}
            onRemoveNomination={handleRemoveNomination}
            onClearAll={handleClearAll}
            onAddFriend={handleAddFriend}
            onRemoveFriend={handleRemoveFriend}
            onGoToRoulette={() => setTab('roulette')}
            onGoToVoting={() => setTab('voting')}
          />
        )}

        {tab === 'roulette' && (
          <RouletteWheel
            movies={rouletteMovies}
            muted={muted}
            isTieBreaker={Boolean(tieBreakerIds && tieBreakerIds.length > 0)}
            onClearTieBreaker={() => setTieBreakerIds(null)}
            onWinner={(movie) => setWinnerState({ movie, decidedBy: 'ruleta' })}
            onGoToOptions={() => setTab('options')}
          />
        )}

        {tab === 'voting' && (
          <VotingPanel
            movies={filteredNominations}
            friends={friends}
            muted={muted}
            onChangeVote={handleChangeVote}
            onSetVotesBatch={handleSetVotesBatch}
            onResetVotes={handleResetVotes}
            onTieBreakInRoulette={handleTieBreakInRoulette}
            onConfirmWinner={(movie) => setWinnerState({ movie, decidedBy: 'votacion' })}
            onGoToOptions={() => setTab('options')}
          />
        )}
      </main>

      {/* Winner Celebration Modal */}
      <WinnerModal
        movie={winnerState?.movie ?? null}
        decidedBy={winnerState?.decidedBy ?? 'ruleta'}
        onClose={() => setWinnerState(null)}
        onMarkWatched={handleMarkWatched}
      />

      {/* Watched History Modal */}
      {showHistory && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-5 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-display text-lg font-bold text-white">
                <History className="h-5 w-5 text-cyan-400" />
                Películas ya vistas ({watched.length})
              </h2>
              <button
                onClick={() => setShowHistory(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {watched.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-800 p-6 text-center text-xs text-slate-400">
                Aún no marcan ninguna película como vista. Cuando salga una ganadora y le den «¡A verla!»,
                aparecerá aquí.
              </p>
            ) : (
              <ul className="space-y-2 max-h-80 overflow-y-auto pr-1">
                {watched.map((w) => (
                  <li
                    key={w.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/60 px-3 py-2.5"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-sm font-semibold text-white">{w.title}</span>
                        <PlatformBadge platform={w.platform} size="xs" />
                      </div>
                      <p className="mt-0.5 text-[11px] text-slate-400">
                        {w.watchedAt} · Propuesta por {w.proposedBy} · Por{' '}
                        {w.decidedBy === 'ruleta' ? 'Ruleta' : 'Votación'}
                      </p>
                    </div>
                    <button
                      onClick={() => setWatched((prev) => prev.filter((item) => item.id !== w.id))}
                      className="rounded-lg p-1 text-slate-500 hover:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export default App
