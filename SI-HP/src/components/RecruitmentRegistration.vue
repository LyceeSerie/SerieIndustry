<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue'
import { t } from '../i18n/ui-text.mjs'
import { draftStore } from '../registration/session-drafts'
import type { PortalRequest } from '../registration/types'
import SuggestionInput from './SuggestionInput.vue'
import UiIcon from './UiIcon.vue'
import settings from '../config/app-settings.json'

type FieldName = 'name'|'schedule'|'description'|'referenceUrl'|'comment'|'deadline'|'contactUrl'
type Field = readonly [FieldName, number, string?]
const conditionFields = ['requirements','welcome'] as const
type Condition = typeof conditionFields[number] | 'attributes' | 'parts'
type Entry = { id: string; revision: number; available?: boolean; listed?: boolean; status?: string; mainGenres?: string[]; subgenres?: string[] }
  & Partial<Record<FieldName,string>> & Partial<Record<Condition,string[]>>
type StoredEntry = Entry & {videoUrl?: string; audioUrl?: string; part?: string}
const props = defineProps<{ request: PortalRequest; bandId: string; recoveryKey: string; embedded?: boolean; mainGenres?: string[]; subgenres?: string[]; partChoices?: string[]; attributeSuggestions?: string[] }>()
const emit = defineEmits<{ dirty: [value: boolean]; saved: [] }>()
const musician = props.bandId === ''
// The embedded editor sits inside the band form but saves independently.
const formId = `recruitment-${useId()}`
const form = ref<HTMLFormElement>()
const fields: Field[] = musician
  ? [['name',120],['schedule',300],['description',4000,'textarea'],['referenceUrl',2048,'url'],['contactUrl',2048,'url']]
  : [['schedule',300],['contactUrl',2048,'url'],['comment',4000,'textarea'],['deadline',10,'date']]
const recovery = draftStore(sessionStorage, props.recoveryKey)
const suggestions = ref<string[]>([])
const profileAttributes = computed(() => [...new Set([...suggestions.value, ...(props.attributeSuggestions||[])])])
const tagFields: readonly Condition[] = musician ? ['parts','attributes'] : conditionFields
const tagInput = ref<Record<Condition,string>>({requirements:'',welcome:'',attributes:'',parts:''})
const entry = ref<Entry>()
const baseline = ref('')
const loaded = ref(false)
const busy = ref(false)
const notice = ref('')
const failed = ref(false)
const savedProfile = computed(() => musician && baseline.value ? JSON.parse(baseline.value) as Entry : undefined)
const canUnlist = computed(() => savedProfile.value?.available===true && savedProfile.value.listed===true)
const listedWithoutContact = computed(() => canUnlist.value && !savedProfile.value?.contactUrl?.trim())
const contactRequired = computed(() => musician && !(listedWithoutContact.value && (!entry.value?.available || !entry.value?.listed)))
const dirty = computed(() => !!entry.value && JSON.stringify(entry.value) !== baseline.value)
const endpoint = '/api/recruitment?' + new URLSearchParams({ bandId: props.bandId })

function blank(): Entry {
  return { id: musician ? 'profile' : crypto.randomUUID(), revision: 0,
    ...Object.fromEntries(fields.map(([key]) => [key, ''])),
    ...(musician ? { available: false, listed: false, mainGenres: [], subgenres: [], attributes: [], parts: [] } : { status: 'draft', requirements: [], welcome: [] }) }
}
const tagLabels = {parts:'recruitment.part',attributes:'labels.attributes',requirements:'recruitment.requirements',welcome:'recruitment.welcome'} as const
const tagLimit = (key: Condition) => key==='parts'?120:60
function addTag(key: Condition, value = tagInput.value[key]) {
  const tag = value.trim()
  const tags = entry.value?.[key]
  if (!tag || tag.length > tagLimit(key) || tags?.includes(tag) || (tags?.length || 0) >= 20 || !entry.value) return
  entry.value[key] = [...(tags || []),tag]
  tagInput.value[key] = ''
}
function addTagOnEnter(event: KeyboardEvent, key: Condition) {
  if (event.defaultPrevented || event.isComposing) return
  event.preventDefault()
  addTag(key)
}
async function load() {
  busy.value = true
  notice.value = ''
  failed.value = false
  try {
    const result = await props.request(endpoint)
    setSuggestions(result.suggestions)
    const saved = recovery.read<StoredEntry>()
    const stored = result.records[0] as StoredEntry | undefined
    if (musician) for (const old of [saved,stored]) {
      if (!old) continue
      old.referenceUrl ??= old.videoUrl || old.audioUrl || ''
      old.parts ??= [...new Set((old.part||'').split(/[,，、\r\n]+/).map(part=>part.trim()).filter(Boolean))]
      delete old.videoUrl
      delete old.audioUrl
      delete old.part
    }
    const original = stored || blank()
    if (musician) {
      original.mainGenres ??= []
      original.subgenres ??= []
      original.attributes ??= []
      original.parts ??= []
    }
    const recoverable = musician || (!!saved && conditionFields.every(key => Array.isArray(saved[key])))
    baseline.value = JSON.stringify(original)
    entry.value = saved && recoverable ? { ...original, ...saved } : { ...original }
    if (saved && recoverable && (saved.revision !== original.revision || (stored && saved.id !== stored.id))) {
      failed.value = true
      notice.value = t('recruitment.stale')
    }
    loaded.value = true
  } catch (error) {
    failed.value = true
    notice.value = (error as Error).message
  } finally {
    busy.value = false
  }
}
async function saveChanges() {
  if (busy.value || !entry.value || !dirty.value) return
  if (musician && !entry.value.parts?.length) throw Error(t('recruitment.partRequired'))
  busy.value = true
  failed.value = false
  try {
    const { id, revision, ...draft } = entry.value
    const { record } = await props.request('/api/recruitment', { bandId: props.bandId, id, revision, draft })
    baseline.value = JSON.stringify(record)
    entry.value = { ...record }
    if (!props.embedded) notice.value = t('recruitment.saved')
    emit('saved')
  } finally {
    busy.value = false
  }
}
function setSuggestions(values: string[] = []) {
  suggestions.value = [...new Set([...settings.vrcBandDb.recruitmentTagSuggestions, ...values])]
}
async function refreshSuggestions() {
  if (!loaded.value || busy.value) return
  try {
    setSuggestions((await props.request(endpoint)).suggestions)
  } catch {
    setSuggestions()
  }
}
async function saveProfile() {
  if (props.embedded) return
  try {
    await saveChanges()
  } catch (error) {
    failed.value = true
    notice.value = (error as Error).message
  }
}
async function unlistProfile() {
  const saved = savedProfile.value
  if (!saved || !canUnlist.value || busy.value) return
  const pending = dirty.value ? entry.value : undefined
  busy.value = true
  failed.value = false
  notice.value = ''
  try {
    const { id, revision, ...draft } = saved
    const { record } = await props.request('/api/recruitment', { bandId: '', id, revision, draft: { ...draft, listed: false } })
    baseline.value = JSON.stringify(record)
    entry.value = pending
      ? { ...record, ...pending, revision: pending.revision===revision ? record.revision : pending.revision, listed: false }
      : { ...record }
    notice.value = t('recruitment.unlisted')
    emit('saved')
  } catch (error) {
    failed.value = true
    notice.value = (error as Error).message
  } finally {
    busy.value = false
  }
}
function validate(open?: () => void) {
  if (!form.value || form.value.checkValidity()) return true
  open?.()
  return form.value.reportValidity()
}
function reloadLatest() {
  if (!dirty.value || window.confirm(t('recruitment.discard'))) {
    recovery.clear()
    void load()
  }
}
watch(entry, value => {
  if (dirty.value) recovery.write(value)
  else recovery.clear()
  emit('dirty', dirty.value)
}, { deep: true })
void load()
defineExpose({ dirty, busy, validate, saveChanges, refreshSuggestions })
</script>

<template>
  <section :class="embedded?'embedded-editor':'card'">
    <h2 v-if="!embedded">{{ t(musician ? 'recruitment.profile' : 'recruitment.listing') }}</h2>
    <Teleport to="body"><form :id="formId" ref="form" @submit.prevent="saveProfile"/></Teleport>
    <p v-if="musician">{{ t('recruitment.profileHelp.options') }}<strong>{{ t('recruitment.profileHelp.saveBoth') }}</strong>{{ t('recruitment.profileHelp.whenSaved') }}<br>
      {{ t('recruitment.profileHelp.fields') }}<strong>{{ t('recruitment.profileHelp.publication') }}</strong>{{ t('recruitment.profileHelp.published') }}<br>
      {{ t('recruitment.profileHelp.permission') }}
    </p>
    <p v-else>{{ t('recruitment.listingHelp') }}</p>
    <p v-if="!loaded && busy">{{ t('recruitment.loading') }}</p>
    <template v-if="loaded">
      <template v-if="entry">
        <fieldset :disabled="busy">
          <template v-if="musician">
            <label class="profile-option"><input v-model="entry.available" :form="formId" type="checkbox" @change="!entry.available && (entry.listed=false)"> {{ t('recruitment.available') }}</label>
            <label v-if="entry.available" class="profile-option"><input v-model="entry.listed" :form="formId" type="checkbox"> {{ t('recruitment.listProfile') }}</label>
          </template>
          <div v-for="key in tagFields" :key="key">
            <div v-if="entry[key]?.length" class="condition-tags" :aria-label="t(tagLabels[key])">
              <button v-for="tag in entry[key]" :key="tag" type="button" class="condition-tag"
                :aria-label="t('recruitment.removeTag',{tag})" @click="entry[key]=entry[key]?.filter(item=>item!==tag)">
                {{ tag }} <UiIcon name="close"/>
              </button>
            </div>
            <div class="tag-entry" @keydown.enter="addTagOnEnter($event,key)">
              <SuggestionInput v-model="tagInput[key]" :options="(key==='parts'?partChoices||[]:key==='attributes'?profileAttributes:suggestions).filter(tag=>!entry?.[key]?.includes(tag))"
                :label="t(tagLabels[key])" :max-length="tagLimit(key)" :form="formId"
                :placeholder="t('recruitment.tagInputPlaceholder')" keep-open-on-select @select="addTag(key,$event)"/>
              <button type="button" :disabled="!tagInput[key].trim()||(entry[key]?.length||0)>=20" @click="addTag(key)">{{ t('recruitment.addTag') }}</button>
            </div>
          </div>
          <label v-for="[key,limit,type] in fields" :key="key">
            <span>{{ t(`recruitment.${key}`) }} <span v-if="key==='name'||key==='contactUrl'&&contactRequired" class="required">*</span></span>
            <textarea v-if="type==='textarea'" v-model="entry[key]" :form="formId" :maxlength="limit"/>
            <input v-else v-model="entry[key]" :form="formId" :type="type||'text'" :maxlength="limit" :required="key==='name'||key==='contactUrl'&&contactRequired" :aria-describedby="musician&&key==='contactUrl'?`${formId}-avatar-help`:undefined">
            <span v-if="musician&&key==='contactUrl'" :id="`${formId}-avatar-help`" class="avatar-help">{{ t('recruitment.contactAvatarHelp') }}</span>
          </label>
          <div v-if="musician" class="profile-genres">
            <fieldset v-for="key in (['mainGenres','subgenres'] as const)" :key="key" class="profile-genre-group">
              <legend>{{ t(key==='mainGenres'?'labels.mainGenre':'labels.subGenre') }}</legend>
              <div class="profile-genre-choices">
                <label v-for="genre in [...new Set([...(key==='mainGenres'?mainGenres||[]:subgenres||[]), ...(entry[key]||[])])]" :key="genre" class="profile-option">
                  <input v-model="entry[key]" :form="formId" type="checkbox" :value="genre"> {{ genre }}
                </label>
                <p v-if="!(key==='mainGenres'?mainGenres?.length:subgenres?.length)&&!entry[key]?.length">{{ t('search.noOptions') }}</p>
              </div>
            </fieldset>
          </div>
          <label v-if="!musician">{{ t('recruitment.status') }}
            <select v-model="entry.status" :form="formId"><option value="draft">{{ t('recruitment.draft') }}</option><option value="published">{{ t('recruitment.published') }}</option><option value="closed">{{ t('recruitment.closed') }}</option></select>
          </label>
        </fieldset>
      </template>
    </template>
    <div v-if="notice||loaded&&!embedded" class="editor-footer">
      <p v-if="notice" class="editor-notice db-multiline" role="status" :class="{error:failed}">{{ notice }}</p>
      <div v-if="failed||!embedded" class="editor-actions">
        <button v-if="failed" type="button" :disabled="busy" @click="loaded?reloadLatest():load()">{{ t('recruitment.retry') }}</button>
        <button v-if="canUnlist" type="button" :disabled="busy" @click="unlistProfile">{{ t('recruitment.unlist') }}</button>
        <button v-if="!embedded" type="submit" :form="formId" class="primary" :disabled="!loaded||busy||!dirty">{{ t('recruitment.save') }}</button>
      </div>
    </div>
  </section>
</template>

<style scoped>
fieldset{display:grid;gap:14px;margin:16px 0 0;padding:0;border:0;min-width:0}
label{display:block}
.profile-option{-webkit-user-select:none;user-select:none;cursor:pointer}
.avatar-help{display:block;margin-top:4px;font-size:12px;color:var(--db-text-muted)}
.profile-genres{display:grid;gap:14px}
.profile-genre-group{display:block;margin:0}
.profile-genre-group legend{font-weight:700;font-size:13px}
.profile-genre-choices{display:flex;flex-wrap:wrap;gap:6px}
.profile-genre-choices label{display:inline-flex;gap:4px;align-items:center;padding:3px 8px;border:1px solid var(--db-border-input);border-radius:var(--db-radius-tag);font-size:13px}
.profile-genre-choices label:has(:checked){border-color:var(--db-primary);background:var(--db-surface-muted)}
.condition-tags{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px}
.condition-tags .condition-tag{display:inline-flex;align-items:center;gap:6px;padding:4px 10px;border-radius:var(--db-radius-tag)}
.condition-tag svg{width:12px;height:12px}
.tag-entry{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:end;gap:8px}
.tag-entry button{height:44px}
input:not([type=checkbox]),select,textarea{display:block;width:100%;padding:10px;font:inherit;color:inherit;background:var(--db-surface-white);border:1px solid var(--db-border-input);border-radius:var(--db-radius-small)}
textarea{min-height:100px;resize:vertical}
button{padding:9px 14px;cursor:pointer;font:inherit;color:inherit;background:var(--db-surface-white);border:1px solid var(--db-border-input);border-radius:var(--db-radius-control)}
button.primary{color:var(--db-surface-white);background:var(--db-primary)}
.editor-footer{display:grid;gap:8px;margin-top:16px}
.editor-notice{margin:0;overflow-wrap:anywhere}
.editor-actions{display:flex;justify-content:flex-end;align-items:stretch;gap:8px}
button:disabled{opacity:.5;cursor:default}
.required,.error{color:var(--db-error,#bc202b)}
</style>
