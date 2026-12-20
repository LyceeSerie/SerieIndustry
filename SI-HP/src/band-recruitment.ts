import settings from './config/app-settings.json'
import { previewAllowed } from './band-events.mjs'

type Listing = { id: string; comment: string; requirements: string[]; welcome: string[]; deadline: string; schedule?: string; contactUrl?: string }
type Summary = { bandId: string; attributes: string[]; schedule?: string }
const previewListing: Listing = {
  id: 'demo', comment: 'VRChatで一緒にライブをしてくれる方を募集しています。',
  requirements: ['週末に活動できる'], welcome: ['ライブ配信経験あり'], deadline: '',
  schedule: '土曜 21時ごろ', contactUrl: 'https://example.com/contact',
}

export async function loadPublicRecruitment(bandId: string, signal: AbortSignal): Promise<Listing[]> {
  if (previewAllowed(import.meta.env.MODE === 'test')) {
    return bandId === 'band-1' ? [previewListing] : []
  }
  if (!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(bandId)) return []
  const url = new URL('/api/recruitment/public', settings.vrcBandDb.registrationUrl)
  url.searchParams.set('bandId', bandId)
  const response = await fetch(url, { signal, credentials: 'omit' })
  if (!response.ok) throw new Error()
  const data = await response.json()
  if (!Array.isArray(data.listings)) throw new Error()
  return data.listings
}

export async function loadRecruitmentSummaries(signal: AbortSignal): Promise<Summary[]> {
  if (previewAllowed(import.meta.env.MODE === 'test')) {
    return [{ bandId: 'band-1', schedule: previewListing.schedule, attributes: [...previewListing.requirements, ...previewListing.welcome] }]
  }
  const url = new URL('/api/recruitment/summaries', settings.vrcBandDb.registrationUrl)
  const response = await fetch(url, { signal, credentials: 'omit' })
  if (!response.ok) throw new Error()
  const data = await response.json()
  if (!Array.isArray(data.summaries)) throw new Error()
  return data.summaries
}
