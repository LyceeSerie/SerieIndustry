// x/y are the logo centre relative to the photo, width is relative to photo width.
const presets = {
  'top-left': [.17,.22,.30,0],
  'top-right': [.83,.22,.30,0],
  'bottom-left': [.17,.78,.30,0],
  'bottom-right': [.83,.78,.30,0],
  separate: [.20,-.22,.36,0],
}
const legacy = {
  'アー写に重ねる 左上': 'top-left', 'アー写に重ねる 右上': 'top-right',
  'アー写に重ねる 左下': 'bottom-left', 'アー写に重ねる 右下': 'bottom-right',
  'アー写に重ねない': 'separate',
}
const clamp = (n, min, max) => Math.max(min, Math.min(max, n))
function read(value) {
  const text = String(value || '').trim().replace(/\s+/g, ' ')
  const values = /^v[12]:/.test(text) ? text.slice(3).split(',').map(Number) : null
  if (values?.length === 4 && values.every(Number.isFinite)) {
    const [x,y,width,angle] = values
    return [clamp(x,0,1),clamp(y,-.5,1),clamp(width,.08,.8),((angle % 360)+360)%360]
  }
  const key = legacy[text] || text
  return [...(Object.prototype.hasOwnProperty.call(presets,key) ? presets[key] : presets.separate)]
}
function write(values) {
  return 'v1:' + read('v1:' + values.join(',')).map(n => Number(n.toFixed(4))).join(',')
}
// v1 presets were written by the migration. Explicit new edits use v2,
// including when the user chooses coordinates identical to a preset.
function writeFree(values) {
  return 'v2:' + write(values).slice(3)
}
function normalize(value) {
  return String(value || '').trim().startsWith('v2:') ? writeFree(read(value)) : write(read(value))
}
function legacyLayout(value) {
  const text = String(value || '').trim()
  if (!text.startsWith('v1:')) return undefined
  const normalized = normalize(text)
  return Object.keys(presets).find(key => write(presets[key]) === normalized)
}
const LogoPosition = {read, write, writeFree, normalize, legacyLayout}
export default LogoPosition
