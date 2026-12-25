import type { Nomination, Platform, Vibe } from '../types'

interface CompactNomination {
  t: string
  b: string
  p: Platform
  v: Vibe
  y?: number
  r?: string
}

export function encodeNominationsToHash(nominations: Nomination[]): string {
  const compact: CompactNomination[] = nominations.map((n) => ({
    t: n.title,
    b: n.proposedBy,
    p: n.platform,
    v: n.vibe,
    ...(n.year ? { y: n.year } : {}),
    ...(n.runtime ? { r: n.runtime } : {}),
  }))
  const json = JSON.stringify(compact)
  const bytes = new TextEncoder().encode(json)
  let binary = ''
  bytes.forEach((b) => {
    binary += String.fromCharCode(b)
  })
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

export function decodeNominationsFromHash(hash: string): Nomination[] | null {
  try {
    const match = hash.match(/lista=([A-Za-z0-9_-]+)/)
    if (!match) return null
    let base64 = match[1].replace(/-/g, '+').replace(/_/g, '/')
    while (base64.length % 4 !== 0) base64 += '='
    const binary = atob(base64)
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0))
    const json = new TextDecoder().decode(bytes)
    const parsed = JSON.parse(json) as CompactNomination[]
    if (!Array.isArray(parsed) || parsed.length === 0) return null
    return parsed.map((item, idx) => ({
      id: `shared-${Date.now()}-${idx}`,
      title: String(item.t || '').slice(0, 80),
      proposedBy: String(item.b || 'Amigo').slice(0, 30),
      platform: item.p === 'disney' || item.p === 'prime' ? item.p : 'other',
      vibe:
        item.v === 'superheroes' ||
        item.v === 'aliens' ||
        item.v === 'robots' ||
        item.v === 'scifi' ||
        item.v === 'action'
          ? item.v
          : 'scifi',
      year: item.y,
      runtime: item.r,
      votes: 0,
    }))
  } catch {
    return null
  }
}
