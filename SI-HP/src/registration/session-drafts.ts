import type { Draft } from './types'
const prefix = 'vbd-unsaved:'
const lifetime = 24 * 60 * 60 * 1000

/** Only editable content belongs here; never store authentication or ownership data. */
export function draftStore(storage: Storage, key: string) {
  const name = prefix + key
  return {
    read<T>(): T | null {
      try {
        const data = JSON.parse(storage.getItem(name) || 'null')
        if (!data || data.version !== 1 || !Number.isFinite(data.at) || Date.now() - data.at > lifetime) {
          storage.removeItem(name)
          return null
        }
        return data.value as T
      } catch { return null }
    },
    write(value: unknown) {
      try { storage.setItem(name, JSON.stringify({ version: 1, at: Date.now(), value })); return true }
      catch { return false }
    },
    clear() { try { storage.removeItem(name) } catch { /* Storage may be unavailable. */ } },
  }
}

export function clearSessionDrafts(storage: Storage) {
  try {
    for (let i = storage.length - 1; i >= 0; i--) {
      const key = storage.key(i)
      if (key?.startsWith(prefix)) storage.removeItem(key)
    }
  } catch { /* Logout must remain possible even if storage is unavailable. */ }
}

export const editableDraft = (draft: Pick<Draft,'band'|'tags'|'extras'|'members'|'links'>) => ({
  band: draft.band, tags: draft.tags, extras: draft.extras, members: draft.members, links: draft.links,
})
