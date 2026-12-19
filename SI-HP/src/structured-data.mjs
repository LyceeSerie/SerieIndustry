import settings from './config/seo.json' with { type: 'json' }
import { t } from './i18n/ui-text.mjs'
import { bandPublicUrl } from './band-public-url.mjs'

const root = settings.origin + '/'
const directory = settings.origin + '/VRCBandDB/'
const unique = values => [...new Set((values || []).filter(value => typeof value === 'string' && value.trim()).map(value => value.trim()))]
export function safePublicUrl(value) {
  try {
    const url = new URL(value)
    return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password ? url.href : ''
  } catch { return '' }
}
export function serializeStructuredData(value) {
  return JSON.stringify(value).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029')
}
export function siteStructuredData() {
  return {
    '@context': 'https://schema.org', '@type': 'WebSite', '@id': root + '#website',
    name: settings.siteName, url: root, description: settings.siteDescription, inLanguage: 'ja',
  }
}
export function artistType(band) {
  const types = unique(band.types)
  if (types.some(type => ['バンド', 'ユニット'].includes(type))) return 'MusicGroup'
  if (types.some(type => ['弾き語り', '歌', '楽器ソロ'].includes(type))) return 'Person'
  return 'Thing' // Unknown activity types do not establish whether an artist is a person or group.
}
/** sameAs is an identity reference, not a list of every outbound link or video. */
export function identityLinks(links = []) {
  return unique(links.map(link => {
    const safe = safePublicUrl(link.url)
    if (!safe) return ''
    const url = new URL(safe), host = url.hostname.replace(/^www\./, ''), path = url.pathname.replace(/\/$/, '')
    if (['x.com', 'twitter.com'].includes(host)) {
      return /^\/[A-Za-z0-9_]{1,15}$/.test(path) && !/^\/(home|intent|share|search|explore|i|settings)$/i.test(path) ? safe : ''
    }
    if (['youtube.com', 'm.youtube.com', 'youtube-nocookie.com', 'youtu.be'].includes(host)) {
      return ['youtube.com', 'm.youtube.com'].includes(host) && /^\/(?:@[^/]+|(?:channel|user|c)\/[^/]+)$/.test(path) ? safe : ''
    }
    if (host === 'bsky.app') return /^\/profile\/[^/]+$/.test(path) ? safe : ''
    if (host === 'tiktok.com') return /^\/@[\w.]+$/.test(path) ? safe : ''
    if (host === 'instagram.com') return /^\/[^/]+$/.test(path) && !/^\/(p|reel|explore|accounts)$/i.test(path) ? safe : ''
    return /公式(?:サイト|ホームページ|HP)|official(?:\s+(?:web)?site)?/i.test(link.label || '') ? safe : ''
  }))
}
export function pageBreadcrumbs(band) {
  return [
    { name: settings.siteName, url: root },
    { name: t('brand.name'), url: directory },
    ...(band ? [{ name: band.name, url: bandPublicUrl(band.id) }] : []),
  ]
}
function breadcrumbNode(url, band) {
  return {
    '@type': 'BreadcrumbList', '@id': url + '#breadcrumbs',
    itemListElement: pageBreadcrumbs(band).map((item, index) => ({ '@type': 'ListItem', position: index + 1, name: item.name, item: item.url })),
  }
}
export function directoryStructuredData(bands, { includeList = true, includeBreadcrumbs = true } = {}) {
  return {
    '@context': 'https://schema.org', '@graph': [
      {
        '@type': 'CollectionPage', '@id': directory + '#webpage', name: t('brand.name'), url: directory,
        description: settings.bandDescription, inLanguage: 'ja', isPartOf: { '@id': root + '#website' },
        ...(includeList ? { mainEntity: { '@id': directory + '#bands' } } : {}),
        ...(includeBreadcrumbs ? { breadcrumb: { '@id': directory + '#breadcrumbs' } } : {}),
      },
      ...(includeList ? [{
        '@type': 'ItemList', '@id': directory + '#bands', numberOfItems: bands.length,
        itemListOrder: 'https://schema.org/ItemListUnordered',
        itemListElement: bands.map((band, index) => ({
          '@type': 'ListItem', position: index + 1,
          item: { '@type': artistType(band), '@id': bandPublicUrl(band.id) + '#artist', name: band.name, url: bandPublicUrl(band.id) },
        })),
      }] : []),
      ...(includeBreadcrumbs ? [breadcrumbNode(directory)] : []),
    ],
  }
}
export function bandStructuredData(band, { includeBreadcrumbs = true } = {}) {
  const url = bandPublicUrl(band.id), type = artistType(band)
  const description = String(band.comment || '').trim() || `${band.name}のバンド・アーティスト情報。`
  const photo = safePublicUrl(band.photo?.url)
  const aliases = unique([band.reading, band.englishName]).filter(name => name !== band.name)
  const profiles = identityLinks(band.links)
  const genres = unique([...(band.genres || []), ...(band.subgenres || [])])
  const modified = Number.isFinite(Date.parse(band.updatedAt)) ? new Date(band.updatedAt).toISOString() : ''
  return {
    '@context': 'https://schema.org', '@graph': [
      {
        '@type': 'WebPage', '@id': url + '#webpage', name: `${band.name}｜${t('brand.name')}`, url,
        description, inLanguage: 'ja', isPartOf: { '@id': directory + '#webpage' },
        mainEntity: { '@id': url + '#artist' },
        ...(includeBreadcrumbs ? { breadcrumb: { '@id': url + '#breadcrumbs' } } : {}),
        ...(modified ? { dateModified: modified } : {}), ...(genres.length ? { keywords: genres } : {}),
        ...(photo ? { primaryImageOfPage: { '@type': 'ImageObject', contentUrl: photo } } : {}),
      },
      {
        '@type': type, '@id': url + '#artist', name: band.name, url, description,
        mainEntityOfPage: { '@id': url + '#webpage' },
        ...(photo ? { image: photo } : {}), ...(profiles.length ? { sameAs: profiles } : {}),
        ...(aliases.length ? { alternateName: aliases } : {}),
        ...(type === 'MusicGroup' && genres.length ? { genre: genres } : {}),
      },
      ...(includeBreadcrumbs ? [breadcrumbNode(url, band)] : []),
    ],
  }
}
