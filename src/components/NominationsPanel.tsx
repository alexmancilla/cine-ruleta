import { useMemo, useState } from 'react'
import {
  Check,
  Dices,
  Film,
  Plus,
  Search,
  Sparkles,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react'
import { CURATED_CATALOG, VIBE_META } from '../data/catalog'
import type { CatalogMovie, Nomination, Platform, Vibe } from '../types'
import { PlatformBadge, VibeBadge } from './PlatformBadge'

interface NominationsPanelProps {
  nominations: Nomination[]
  friends: string[]
  onAddNomination: (nom: Omit<Nomination, 'id' | 'votes'>) => void
  onRemoveNomination: (id: string) => void
  onClearAll: () => void
  onAddFriend: (name: string) => void
  onRemoveFriend: (name: string) => void
  onGoToRoulette: () => void
  onGoToVoting: () => void
}

export function NominationsPanel({
  nominations,
  friends,
  onAddNomination,
  onRemoveNomination,
  onClearAll,
  onAddFriend,
  onRemoveFriend,
  onGoToRoulette,
  onGoToVoting,
}: NominationsPanelProps) {
  const [selectedFriend, setSelectedFriend] = useState(friends[0] || 'Alex')
  const [newFriendInput, setNewFriendInput] = useState('')
  const [showAddFriend, setShowAddFriend] = useState(false)

  // Custom movie form
  const [title, setTitle] = useState('')
  const [platform, setPlatform] = useState<Platform>('disney')
  const [vibe, setVibe] = useState<Vibe>('scifi')

  // Catalog filters
  const [catalogSearch, setCatalogSearch] = useState('')
  const [catalogPlatform, setCatalogPlatform] = useState<'all' | 'disney' | 'prime'>('all')
  const [catalogVibe, setCatalogVibe] = useState<'all' | Vibe>('all')

  const nominatedTitles = useMemo(
    () => new Set(nominations.map((n) => n.title.toLowerCase())),
    [nominations]
  )

  const filteredCatalog = useMemo(() => {
    return CURATED_CATALOG.filter((m) => {
      if (catalogPlatform !== 'all' && m.platform !== catalogPlatform) return false
      if (catalogVibe !== 'all' && m.vibe !== catalogVibe) return false
      if (catalogSearch.trim()) {
        const q = catalogSearch.toLowerCase()
        return (
          m.title.toLowerCase().includes(q) ||
          m.pitch.toLowerCase().includes(q) ||
          VIBE_META[m.vibe].label.toLowerCase().includes(q)
        )
      }
      return true
    })
  }, [catalogPlatform, catalogVibe, catalogSearch])

  const handleAddCustom = (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return
    onAddNomination({
      title: title.trim(),
      proposedBy: selectedFriend,
      platform,
      vibe,
    })
    setTitle('')
  }

  const handleQuickAddFromCatalog = (movie: CatalogMovie) => {
    if (nominatedTitles.has(movie.title.toLowerCase())) return
    onAddNomination({
      title: movie.title,
      proposedBy: selectedFriend,
      platform: movie.platform,
      vibe: movie.vibe,
      year: movie.year,
      runtime: movie.runtime,
      pitch: movie.pitch,
    })
  }

  const handleSurprisePick = () => {
    const available = filteredCatalog.filter((m) => !nominatedTitles.has(m.title.toLowerCase()))
    if (available.length === 0) return
    const pick = available[Math.floor(Math.random() * available.length)]
    handleQuickAddFromCatalog(pick)
  }

  const handleCreateFriend = (e: React.FormEvent) => {
    e.preventDefault()
    const clean = newFriendInput.trim()
    if (!clean) return
    onAddFriend(clean)
    setSelectedFriend(clean)
    setNewFriendInput('')
    setShowAddFriend(false)
  }

  const handleDeleteFriend = (name: string) => {
    if (friends.length <= 1) return
    onRemoveFriend(name)
    if (selectedFriend === name) {
      const next = friends.find((f) => f !== name)
      if (next) setSelectedFriend(next)
    }
  }

  return (
    <div className="space-y-6">
      {/* Top Grid: Custom Add + Current List */}
      <div className="grid gap-5 lg:grid-cols-2">
        {/* Left: Add a movie */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/65 p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-bold text-white">
              <Film className="h-4 w-4 text-cyan-400" />
              Proponer película
            </h2>
            <span className="text-xs text-slate-400">1 por amigo o las que quieran</span>
          </div>

          {/* Friend selector chips */}
          <div className="mb-4 space-y-2">
            <label className="text-xs font-semibold text-slate-300">¿Quién propone?</label>
            <div className="flex flex-wrap items-center gap-1.5">
              {friends.map((friend) => {
                const isSelected = selectedFriend === friend
                return (
                  <div
                    key={friend}
                    className={`inline-flex items-center rounded-full border text-xs font-semibold transition ${
                      isSelected
                        ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                        : 'border-slate-700 bg-slate-800/80 text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedFriend(friend)}
                      className="py-1 pl-3 pr-2"
                    >
                      {friend}
                    </button>
                    {friends.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleDeleteFriend(friend)}
                        aria-label={`Eliminar a ${friend}`}
                        title={`Eliminar a ${friend}`}
                        className="mr-1 flex h-4 w-4 items-center justify-center rounded-full text-slate-400 transition hover:bg-rose-500/25 hover:text-rose-300"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                )
              })}
              {!showAddFriend ? (
                <button
                  type="button"
                  onClick={() => setShowAddFriend(true)}
                  className="inline-flex items-center gap-1 rounded-full border border-dashed border-cyan-500/50 bg-cyan-500/5 px-3 py-1 text-xs font-semibold text-cyan-300 hover:border-cyan-400 hover:bg-cyan-500/15"
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  + Amigo
                </button>
              ) : (
                <form onSubmit={handleCreateFriend} className="inline-flex items-center gap-1">
                  <input
                    autoFocus
                    type="text"
                    value={newFriendInput}
                    onChange={(e) => setNewFriendInput(e.target.value)}
                    placeholder="Nombre..."
                    className="w-28 rounded-full border border-cyan-400/60 bg-slate-950 px-2.5 py-1 text-xs text-white focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="rounded-full bg-cyan-500 px-2.5 py-1 text-xs font-bold text-slate-950"
                  >
                    OK
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowAddFriend(false)
                      setNewFriendInput('')
                    }}
                    aria-label="Cancelar"
                    className="flex h-6 w-6 items-center justify-center rounded-full text-slate-400 hover:bg-slate-800 hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </form>
              )}
            </div>
          </div>

          <form onSubmit={handleAddCustom} className="space-y-3">
            <div>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ej. Dune: Parte Dos, Avengers, Alien..."
                className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-400">Plataforma</label>
                <div className="grid grid-cols-3 gap-1 rounded-xl border border-slate-800 bg-slate-950/80 p-1">
                  {(
                    [
                      { id: 'disney', label: 'Disney+' },
                      { id: 'prime', label: 'Prime' },
                      { id: 'other', label: 'Otra' },
                    ] as const
                  ).map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setPlatform(p.id)}
                      className={`rounded-lg py-1.5 text-[11px] font-semibold transition ${
                        platform === p.id
                          ? 'bg-cyan-500 text-slate-950'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-400">Género</label>
                <select
                  value={vibe}
                  onChange={(e) => setVibe(e.target.value as Vibe)}
                  className="w-full rounded-xl border border-slate-800 bg-slate-950/80 px-3 py-2 text-xs text-slate-200 focus:border-cyan-400 focus:outline-none"
                >
                  {Object.entries(VIBE_META).map(([key, val]) => (
                    <option key={key} value={key}>
                      {val.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <button
              type="submit"
              disabled={!title.trim()}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-500 px-4 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-cyan-400 disabled:opacity-40"
            >
              <Plus className="h-4 w-4" />
              Agregar opción de {selectedFriend}
            </button>
          </form>
        </div>

        {/* Right: Current nominated list */}
        <div className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/65 p-5">
          <div>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-bold text-white">
                Lista de esta noche ({nominations.length})
              </h2>
              {nominations.length > 0 && (
                <button
                  onClick={onClearAll}
                  className="text-xs font-medium text-slate-400 hover:text-rose-400 transition"
                >
                  Limpiar lista
                </button>
              )}
            </div>

            {nominations.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-700 bg-slate-950/40 p-6 text-center text-xs text-slate-400">
                Todavía no hay películas en la lista. Agrega una arriba o elige rápido del catálogo sci-fi de
                abajo.
              </div>
            ) : (
              <ul className="space-y-2 max-h-[250px] overflow-y-auto pr-1">
                {nominations.map((nom) => (
                  <li
                    key={nom.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-2.5"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="truncate text-sm font-semibold text-white">{nom.title}</span>
                        <PlatformBadge platform={nom.platform} size="xs" />
                      </div>
                      <p className="mt-0.5 text-[11px] text-slate-400">
                        Propuesta por <span className="text-cyan-300 font-medium">{nom.proposedBy}</span>
                        {nom.runtime ? ` · ${nom.runtime}` : ''}
                      </p>
                    </div>
                    <button
                      onClick={() => onRemoveNomination(nom.id)}
                      aria-label={`Quitar ${nom.title}`}
                      className="rounded-lg p-1.5 text-slate-500 transition hover:bg-rose-500/15 hover:text-rose-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {nominations.length >= 2 && (
            <div className="mt-4 grid grid-cols-2 gap-2.5 pt-3 border-t border-slate-800">
              <button
                onClick={onGoToRoulette}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-500 px-3 py-2.5 text-xs font-bold text-slate-950 shadow-md shadow-cyan-500/20 hover:brightness-110"
              >
                <Sparkles className="h-4 w-4" />
                Ir a la Ruleta
              </button>
              <button
                onClick={onGoToVoting}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3 py-2.5 text-xs font-bold text-white hover:bg-slate-700"
              >
                Ir a Votación
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Curated Sci-Fi / Action Catalog for Disney+ & Prime Video */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/55 p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-bold text-white">
                Sugerencias rápidas (Disney+ y Prime Video MX)
              </h2>
              <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                Verificado MX · Suscripción
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-400">
              40 pelis incluidas en Disney+ y Prime Video México (sin renta). Se agregan a nombre de{' '}
              <span className="font-semibold text-cyan-300">{selectedFriend}</span>.
            </p>
          </div>

          <button
            onClick={handleSurprisePick}
            className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-500/15 px-3 py-2 text-xs font-semibold text-amber-200 transition hover:bg-amber-500/25"
          >
            <Dices className="h-4 w-4" />
            Agregar una al azar
          </button>
        </div>

        {/* Filters */}
        <div className="mb-4 flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[180px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={catalogSearch}
              onChange={(e) => setCatalogSearch(e.target.value)}
              placeholder="Buscar Avengers, Alien, Dune, robot..."
              className="w-full rounded-xl border border-slate-800 bg-slate-950/80 py-2 pl-9 pr-3 text-xs text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
            />
          </div>

          <div className="flex rounded-xl border border-slate-800 bg-slate-950/80 p-1">
            {(
              [
                { id: 'all', label: 'Todas' },
                { id: 'disney', label: 'Disney+' },
                { id: 'prime', label: 'Prime Video' },
              ] as const
            ).map((p) => (
              <button
                key={p.id}
                onClick={() => setCatalogPlatform(p.id)}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                  catalogPlatform === p.id
                    ? 'bg-cyan-500 text-slate-950'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-1.5">
            <button
              onClick={() => setCatalogVibe('all')}
              className={`rounded-full px-2.5 py-1 text-[11px] font-semibold border transition ${
                catalogVibe === 'all'
                  ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                  : 'border-slate-800 bg-slate-950/60 text-slate-400 hover:text-white'
              }`}
            >
              Todos los géneros
            </button>
            {(Object.keys(VIBE_META) as Vibe[]).map((v) => (
              <button
                key={v}
                onClick={() => setCatalogVibe(v)}
                className={`rounded-full px-2.5 py-1 text-[11px] font-semibold border transition ${
                  catalogVibe === v
                    ? VIBE_META[v].color
                    : 'border-slate-800 bg-slate-950/60 text-slate-400 hover:text-white'
                }`}
              >
                {VIBE_META[v].label}
              </button>
            ))}
          </div>
        </div>

        {/* Catalog Grid */}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filteredCatalog.map((movie) => {
            const added = nominatedTitles.has(movie.title.toLowerCase())
            return (
              <div
                key={movie.id}
                className={`flex flex-col justify-between rounded-xl border p-3.5 transition ${
                  added
                    ? 'border-emerald-500/40 bg-emerald-500/5'
                    : 'border-slate-800 bg-slate-950/65 hover:border-slate-700'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-bold text-white leading-snug">{movie.title}</h3>
                    <PlatformBadge platform={movie.platform} size="xs" />
                  </div>
                  <div className="mt-1.5 flex items-center gap-2 text-[11px] text-slate-400">
                    <VibeBadge vibe={movie.vibe} />
                    <span>{movie.year}</span>
                    <span>·</span>
                    <span>{movie.runtime}</span>
                  </div>
                  <p className="mt-2 text-xs text-slate-400 leading-relaxed">{movie.pitch}</p>
                </div>

                <button
                  onClick={() => handleQuickAddFromCatalog(movie)}
                  disabled={added}
                  className={`mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-semibold transition ${
                    added
                      ? 'bg-emerald-500/15 text-emerald-300 cursor-default'
                      : 'bg-slate-800 text-slate-200 hover:bg-cyan-500 hover:text-slate-950'
                  }`}
                >
                  {added ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      En la lista
                    </>
                  ) : (
                    <>
                      <Plus className="h-3.5 w-3.5" />
                      Agregar ({selectedFriend})
                    </>
                  )}
                </button>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
