import config from './config/seo.json' with { type: 'json' }

export function bandPublicPath(id) {
  return `/VRCBandDB/bands/${encodeURIComponent(id)}/`
}
export function bandPublicUrl(id, origin = config.origin) {
  return new URL(bandPublicPath(id), origin).href
}
export function bandSharePath(id) {
  return `/VRCBandDB/share/${encodeURIComponent(id)}/`
}
export function bandShareUrl(id, origin = config.origin) {
  return new URL(bandSharePath(id), origin).href
}
