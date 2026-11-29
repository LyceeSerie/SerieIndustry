import widths from './config/image-sizes.json' with { type: 'json' }

// Drive small thumbnails can flatten transparent PNGs onto black, even with PNG/WebP output.
// Only artist-photo use cases opt in; icons, fallback icons and logos keep their source URL.
export function imageDisplayUrl(value, purpose = 'photo') {
  if (!value) return ''
  try {
    const url = new URL(value)
    if (url.origin !== 'https://drive.google.com' || url.pathname !== '/thumbnail' || url.username || url.password) return value
    if ([...url.searchParams.keys()].some(key => !['id', 'sz'].includes(key))) return value
    const id = url.searchParams.get('id')
    if (!id || !/^[-\w]+$/.test(id)) return value
    if (!widths.driveThumbnailResizePurposes.includes(purpose)) return value
    const requested = Object.prototype.hasOwnProperty.call(widths, purpose) ? widths[purpose] : widths.photo
    const width = typeof requested === 'number' && Number.isInteger(requested) && requested > 0 ? requested : widths.photo
    url.searchParams.set('sz', `w${width}`)
    return url.href
  } catch { return value }
}
