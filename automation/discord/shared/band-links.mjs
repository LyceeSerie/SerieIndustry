import templates from './link-templates.json' with { type: 'json' }

// Also embedded in Apps Script and the downloadable editors by sync:editor.
const field = 'リンク一覧'
const legacy = ['SNSリンク（X/Twitter）', 'SNSリンク（Youtube）', 'VRC Groupリンク',
  ...Array.from({length: 5}, (_, i) => 'その他SNSリンク' + (i + 1))]
const limit = 20
const byType = new Map(templates.map(item => [item.type, item]))
const clean = value => String(value ?? '').trim()
const folded = value => clean(value).normalize('NFKC').toLowerCase()
const serviceForHost = host => templates.find(item => item.hosts?.some(domain => host === domain || host.endsWith('.' + domain)))
function byLabel(label) {
  const text = folded(label)
  return templates.find(item => [item.label, ...(item.aliases || [])].some(name => folded(name) === text) ||
    item.titleSuffixes?.some(suffix => text.endsWith(folded(suffix))))
}

function hostOf(url) {
  const match = /^https?:\/\/([a-z0-9.-]+)(?::(\d{1,5}))?(?:[/?#]|$)/i.exec(url)
  if (!match || (match[2] && +match[2] > 65535) || /[\s\\<>"\x00-\x1f]/.test(url)) return ''
  const host = match[1].toLowerCase()
  const labels = host.split('.')
  if (labels.some(label => !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label))) return ''
  // Reject malformed numeric hosts before they reach the browser's URL parser.
  if (/^[0-9]+$/.test(labels[labels.length-1]) &&
      (labels.length !== 4 || labels.some(label => !/^(0|[1-9][0-9]{0,2})$/.test(label) || +label > 255))) return ''
  return host
}

function domainMismatch(type, value) {
  const host = hostOf(clean(value))
  return Boolean(host && byType.get(type)?.hosts?.every(domain => host !== domain && !host.endsWith('.' + domain)))
}

function fromDisplay(label, url, fixedType) {
  const host = hostOf(url)
  const byName = byLabel(label)
  const named = byName?.type === 'email' && host ? undefined : byName
  const service = byType.get(fixedType) || named || serviceForHost(host)
  const type = service?.type || 'other'
  // Coalesce spelling variants, but keep descriptive titles and legacy contact labels.
  const canonical = named === service && service?.canonicalLabel
  return { type, label: canonical || label === service?.label ? '' : label, url }
}

function readLegacy(band) {
  return legacy.flatMap((key, index) => {
    const raw = clean(band[key])
    if (!raw) return []
    if (index < 3) {
      const service = byType.get(['x','youtube','vrc'][index])
      const url = service.handle && /^@[^\s/?#]+$/.test(raw) ? service.handle + encodeURIComponent(raw.slice(1)) : raw
      return [{type: service.type, label: '', url}]
    }
    if (/^https?:\/\//i.test(raw)) return [fromDisplay('その他リンク' + (index - 2), raw)]
    const match = /^([^:：]+)[:：]\s*(.+)$/u.exec(raw)
    return [match ? fromDisplay(clean(match[1]), clean(match[2])) : {type:'other', label:'', url:raw}]
  })
}

function read(band) {
  const value = band[field]
  if (value === undefined || value === null || value === '') return readLegacy(band)
  const rows = typeof value === 'string' ? JSON.parse(value) : value
  return normalize(rows)
}

function normalize(rows) {
  if (!Array.isArray(rows) || rows.length > limit) throw Error('リンクは20件以内で指定してください。')
  return rows.map((row, index) => {
    const bad = () => { throw Error('リンク' + (index + 1) + 'の種別・タイトル・リンク先を確認してください。') }
    if (!row || typeof row.type !== 'string' || typeof row.url !== 'string' ||
        (row.label !== undefined && typeof row.label !== 'string')) bad()
    const selected = byType.get(folded(row.type))
    if (!selected) bad()
    const inferred = selected.type === 'other' ? fromDisplay(clean(row.label), clean(row.url)) : null
    const service = inferred ? byType.get(inferred.type) : selected
    if (!service) bad()
    let url = clean(row.url)
    const label = clean(row.label)
    if (/[\x00-\x1f]/.test(label) || label.length > 4000) bad()
    if (service.handle && /^@[^\s/?#]+$/.test(url)) url = service.handle + encodeURIComponent(url.slice(1))
    if (service.type === 'email') {
      url = url.replace(/^mailto:/i, '')
      if (!/^[^\s@:?&#]+@[^\s@:?&#]+\.[^\s@:?&#]+$/.test(url)) bad()
      url = 'mailto:' + url
    } else if (!hostOf(url)) bad()
    return fromDisplay(label, url, service.type)
  })
}

function display(row) {
  return {label: row.label || byType.get(row.type)?.label || 'その他', url: row.url}
}

const BandLinks = {field, legacy, limit, templates, domainMismatch, fromDisplay, readLegacy, read, normalize, display}
export default BandLinks
