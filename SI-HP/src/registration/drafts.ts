import { editor as C } from './schema'
import { joinNamedLink, logoPosition } from '../band-media.mjs'
import type { Band, Draft } from './types'

export function makeDraft(band: Band, meta: Partial<Draft> = {}, suggestedChoices:Record<string,string[]> = {}): Draft {
  const full = { ...C.blank(), ...band }
  if (Array.isArray(full[C.Links.field])) full[C.Links.field] = JSON.stringify(full[C.Links.field])
  const tags: Draft['tags'] = {}
  const extras: Draft['extras'] = {}
  if (!full['ロゴ配置位置']?.trim()) full['ロゴ配置位置'] = 'アー写に重ねない'

  for (const key of [...C.multiple, 'サブジャンル']) {
    const values = C.tagItems(full[key] || '', key)
    const choices = suggestedChoices[key] || C.defaults[key] || []
    tags[key] = values.filter(value => choices.includes(value))
    extras[key] = values.filter(value => !choices.includes(value))
  }
  const links = withPrimaryX(C.Links.read(full))
  for (const type of ['youtube', 'vrc']) {
    if (!links.some(row => row.type === type)) links.push({type, label:'', url:''})
  }
  return {
    ...meta,
    band: full,
    tags,
    extras,
    members: C.memberRows(full['バンドメンバー'] || ''),
    links,
  }
}

function withPrimaryX(rows: Draft['links']): Draft['links'] {
  return rows[0]?.type === 'x' ? rows : [{type:'x', label:'', url:''}, ...rows]
}

// Older session drafts kept the five custom titles and targets in an object.
export function restoreDraftContent(content: Draft) {
  if (Array.isArray(content.links)) return { ...content, links: withPrimaryX(content.links) }
  const old = content.links as Record<string, { title: string; url: string }>
  const band = { ...content.band }
  for (const key of C.Links.legacy.slice(3)) delete band[key]
  const rows = C.Links.read(band)
  for (const [key, row] of Object.entries(old || {})) {
    if (!row.title && !row.url) continue
    if (!row.url || !row.title) rows.push({type:'other', label:row.title, url:row.url})
    else rows.push(...C.Links.read({[key]:joinNamedLink(row.title,row.url)}))
  }
  return { ...content, links: withPrimaryX(rows) }
}

/** Convert editable rows to the existing storage format, without changing metadata. */
export function serializeDraft(draft: Draft): Band {
  const band = { ...draft.band }
  for (const key of [...C.multiple, 'サブジャンル']) {
    band[key] = C.tagText([...(draft.tags[key] || []), ...(draft.extras[key] || [])])
  }
  band['バンドメンバー'] = C.memberText(draft.members)
  if (band['ロゴ']) band['ロゴ配置位置'] = logoPosition(band['ロゴ配置位置'])
  const rows = draft.links.filter(row => row.url.trim() || (row.label.trim() && row.type === 'other'))
  if (band[C.Links.field] || JSON.stringify(rows) !== JSON.stringify(C.Links.read(band))) {
    band[C.Links.field] = JSON.stringify(C.Links.normalize(rows))
    for (const key of C.Links.legacy) delete band[key]
  }
  return band
}

export function outputDraft(draft: Draft, admin: boolean): Band {
  const band = JSON.parse(C.output([serializeDraft(draft)], { admin }))[0]
  // Explicit empty field clears a saved crop while legacy writers can omit it.
  band['画像表示切り抜き'] = draft.band['画像表示切り抜き'] || ''
  return band
}

export const bandNameKey = (name: string) => name.normalize('NFKC').trim().replace(/\s+/g, ' ').toLowerCase()
export function hasDuplicateSavedBand(name: string, drafts: Draft[]) {
  return drafts.some(draft => draft.id && draft.status !== 'deleted' && bandNameKey(draft.band['活動名'] || '') === bandNameKey(name))
}
