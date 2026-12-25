export type Platform = 'disney' | 'prime' | 'other'

export type Vibe = 'superheroes' | 'aliens' | 'robots' | 'scifi' | 'action'

export type PlatformFilter = 'all' | 'disney' | 'prime'

export type AppTab = 'options' | 'roulette' | 'voting'

export interface CatalogMovie {
  id: string
  title: string
  platform: Platform
  vibe: Vibe
  year: number
  runtime: string
  pitch: string
}

export interface Nomination {
  id: string
  title: string
  proposedBy: string
  platform: Platform
  vibe: Vibe
  year?: number
  runtime?: string
  pitch?: string
  votes: number
}

export interface WatchedMovie {
  id: string
  title: string
  platform: Platform
  proposedBy: string
  watchedAt: string
  decidedBy: 'ruleta' | 'votacion'
}
