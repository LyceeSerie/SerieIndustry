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
    image.src = url
  })
  if (checks.size >= 128) checks.delete(checks.keys().next().value!)
  checks.set(url, check)
  return check
}
