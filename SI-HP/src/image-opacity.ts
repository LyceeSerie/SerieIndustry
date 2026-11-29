// Unknown (including CORS-denied) images retain their original appearance.
const checks = new Map<string, Promise<boolean>>()
export function isOpaqueImage(url: string): Promise<boolean> {
  const cached = checks.get(url)
  if (cached) return cached
  const check = new Promise<boolean>(resolve => {
    const image = new Image()
    image.crossOrigin = 'anonymous'
    image.referrerPolicy = 'no-referrer'
    const timer = setTimeout(() => resolve(false), 10000)
    const finish = (opaque: boolean) => { clearTimeout(timer); resolve(opaque) }
    image.onerror = () => finish(false)
    image.onload = () => {
      try {
        if (!image.naturalWidth || image.naturalWidth * image.naturalHeight > 16777216) return finish(false)
        const canvas = document.createElement('canvas')
        canvas.width = image.naturalWidth
        canvas.height = image.naturalHeight
        const context = canvas.getContext('2d', { willReadFrequently: true })
        if (!context) return finish(false)
        context.drawImage(image, 0, 0)
        const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data
        for (let i = 3; i < pixels.length; i += 4) if (pixels[i] !== 255) return finish(false)
        finish(true)
      } catch { finish(false) }
    }
    // Drive thumbnail redirects can fail anonymous CORS even when normal display succeeds.
    let probeUrl = url
    try {
      const parsed = new URL(url)
      const id = parsed.searchParams.get('id')
      if (parsed.hostname === 'drive.google.com' && parsed.pathname === '/thumbnail' && id && /^[-\w]+$/.test(id)) {
        const requested = parsed.searchParams.get('sz') || 'w1600'
        const size = /^w[1-9][0-9]{0,3}$/.test(requested) ? requested : 'w1600'
        probeUrl = `https://lh3.googleusercontent.com/d/${id}=${size}`
      }
    } catch { /* Other image sources retain their original URL. */ }
    image.src = probeUrl
  })
  if (checks.size >= 128) checks.delete(checks.keys().next().value!)
  checks.set(url, check)
  return check
}
