type Image = { url: string; source: string }
type AvatarBand = {
  icon: Image | null; logo: Image | null; photo: Image | null
  links: { url: string }[]
  members?: { twitterId: string }[]
}
function xImage(value: string): Image | null {
  const text = value.trim()
  const match = /^https?:\/\/(?:www\.)?(?:x\.com|twitter\.com)\/([A-Za-z0-9_]{1,15})\/?(?:[?#][^\s]*)?$/i.exec(text)
  const id = match ? match[1]! : text.replace(/^@/, '')
  if (['home', 'explore', 'search', 'intent', 'share', 'i', 'settings', 'notifications', 'messages'].includes(id.toLowerCase())) return null
  if (!/^[a-zA-Z0-9_]{1,15}$/.test(id)) return null
  return { url: `https://unavatar.io/x/${encodeURIComponent(id)}?fallback=false`, source: `https://x.com/${id}` }
}
export function xProfileAvatar(link: string): Image | null {
  try {
    const url = new URL(link)
    if (!['https:', 'http:'].includes(url.protocol) ||
        !['x.com', 'www.x.com', 'twitter.com', 'www.twitter.com'].includes(url.hostname)) return null
    const path = url.pathname.split('/').filter(Boolean)
    return path.length === 1 ? xImage(path[0]!) : null
  } catch {
    return null
  }
}

// Add a resolver here when another service supports profile avatars.
const contactAvatarResolvers = [xProfileAvatar]

export function contactProfile(link: string): { url: string; avatar: Image } | null {
  for (const resolve of contactAvatarResolvers) {
    const avatar = resolve(link)
    if (avatar) return { url: avatar.source, avatar }
  }
  return null
}

export function bandAvatar(band: AvatarBand): Image | null {
  if (band.icon || band.logo || band.photo) return band.icon || band.logo || band.photo
  for (const link of band.links) {
    const image = xProfileAvatar(link.url)
    if (image) return image
  }
  for (const member of band.members || []) {
    const image = xImage(member.twitterId)
    if (image) return image
  }
  return null
}
