import widths from './config/image-sizes.json' with { type: 'json' }

// Resize only recognized Drive thumbnails; never rewrite signed or arbitrary external URLs.
export function imageDisplayUrl(value, purpose = 'photo') {
  if (!value) return ''
  try {
    const url = new URL(value)
    if (url.origin !== 'https://drive.google.com' || url.pathname !== '/thumbnail' || url.username || url.password) return value
    if ([...url.searchParams.keys()].some(key => !['id', 'sz'].includes(key))) return value
    const id = url.searchParams.get('id')
    if (!id || !/^[-\w]+$/.test(id)) return value
    const width = Object.prototype.hasOwnProperty.call(widths, purpose) ? widths[purpose] : widths.photo
    url.searchParams.set('sz', `w${width}`)
    return url.href
  } catch { return value }
}
