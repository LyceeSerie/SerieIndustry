<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import BandImage from './BandImage.vue'
import BandVisual from './BandVisual.vue'
import { bandImage, logoLayout, logoPosition } from '../band-media.mjs'
import { cropField, readCrops, withCrop } from '../image-crop'
import { editor, labels } from '../registration/schema'
import { t } from '../i18n/ui-text.mjs'
import { reviewDiff } from '../registration/review-diff.mjs'
import type { Band, PortalRequest } from '../registration/types'

type RecordSummary = { id:string; name:string; status:string; revision:number }
type History = { at:string; revision:number; status:string; band:Band; previous:Band|null }
type Review = { history:History[]; pages:number; page:number; canReopen:boolean; record:RecordSummary & {
  band:Band; published:Band|null; summary:string
} }
const props = defineProps<{request:PortalRequest;registrationId?:string;linkedId?:string;linkedRevision?:number}>()
const emit = defineEmits<{records:[records:RecordSummary[]]}>()
const records = ref<RecordSummary[]>([])
const review = ref<Review>()
const selectedId = ref('')
const selectedHistory = ref(-1)
const layout = ref<'split'|'stack'>(window.matchMedia('(max-width:760px)').matches?'stack':'split')
const busy = ref(false)
const notice = ref('')
const failed = ref(false)
let selectionPending = false
const statusLabel: Record<string,string> = {pending:'承認待ち',approved:'承認済み',rejected:'却下済み',deleted:'掲載削除済み'}
const selected = computed(() => review.value?.history[selectedHistory.value])
const after = computed(() => selected.value?.band || review.value?.record.band)
const before = computed(() => selected.value
  ? selected.value.previous
  : review.value?.record.published)
function fieldValue(band:Band|null|undefined,key:string) {
  if (key===editor.Links.field) {
    return band ? editor.Links.read(band).map(row=>{
      const link = editor.Links.display(row)
      return link.label + ' ' + link.url
    }).join('\n') : ''
  }
  return band?.[key] || ''
}
const imageFields = ['ロゴ','アイコン','アー写','ロゴ配置位置',cropField]
const imageChanges = computed(()=>imageFields.filter(key=>fieldValue(before.value,key)!==fieldValue(after.value,key)))
const textChanges = computed(() => editor.fields
  .filter(key=>!editor.Links.legacy.includes(key) && !imageFields.includes(key))
  .map(key=>({key,old:fieldValue(before.value,key),new:fieldValue(after.value,key)}))
  .filter(row=>row.old!==row.new)
  .map(row=>({key:row.key,...reviewDiff(row.old,row.new)})))
function visual(band:Band|null|undefined) {
  const crops = readCrops(band?.[cropField])
  return {
    icon:withCrop(bandImage(band?.['アイコン']),crops['アイコン']),
    logo:withCrop(bandImage(band?.['ロゴ']),crops['ロゴ']),
    photo:withCrop(bandImage(band?.['アー写']),crops['アー写']),
    layout:logoLayout(band?.['ロゴ配置位置']),position:logoPosition(band?.['ロゴ配置位置']),
  }
}
const previews = computed(() => ['before','after'].map((side,index)=>{const band=index?after.value:before.value;return {side,title:t(index?'moderationDiff.after':'moderationDiff.before'),band,media:visual(band)}}))
async function perform(operation:()=>Promise<void>) {
  if(busy.value)return
  busy.value=true;notice.value='';failed.value=false
  try{await operation()}catch(error){failed.value=true;notice.value=(error as Error).message}finally{
    busy.value=false
    if(selectionPending){
      selectionPending=false
      if(props.registrationId)select(props.registrationId)
    }
  }
}
let linkedVersionOpened = false
async function fetchReview(id:string,page=1) {
  const params=new URLSearchParams({registrationId:id,page:String(page)})
  const revision=!linkedVersionOpened && id===props.linkedId ? props.linkedRevision : undefined
  if(revision)params.set('revision',String(revision))
  const result:Review=await props.request('/api/moderation?'+params)
  if(id!==props.registrationId)return
  review.value=result
  selectedHistory.value=-1
  if(revision){
    linkedVersionOpened=true
    if(revision!==result.record.revision){
      selectedHistory.value=result.history.findIndex(entry=>entry.revision===revision)
      notice.value=t(selectedHistory.value>=0?'moderationDiff.historicalLink':'moderationDiff.missingLinkedVersion',{revision})
    }
  }
}
function select(id:string,page=1) {
  void perform(async()=>{
    if(id!==selectedId.value)review.value=undefined
    selectedId.value=id
    await fetchReview(id,page)
  })
}
function load() {
  void perform(async()=>{
    const data=await props.request('/api/moderation')
    records.value=data.records
    emit('records',records.value)
    if(props.registrationId)await fetchReview(props.registrationId)
  })
}
const actionLabels={approve:'承認に投票',reject:'却下に投票',reopen:'再承認（審査に戻す）'}
function act(action:keyof typeof actionLabels) {
  const record=review.value?.record
  if(!record||selectedHistory.value!==-1||!window.confirm(record.band['活動名']+'：'+actionLabels[action]+'を実行しますか？'))return
  void perform(async()=>{
    const result=await props.request('/api/moderation',{action,registrationId:record.id,revision:record.revision})
    const row=records.value.find(item=>item.id===record.id)
    if(row){row.status=result.status;row.revision=result.revision;emit('records',records.value)}
    await fetchReview(record.id)
    notice.value=(statusLabel[result.status]||result.status)+'。'+result.summary
  })
}
watch(()=>props.registrationId, id=>{
  selectedId.value=id||''
  review.value=undefined
  if(!id)return
  if(busy.value)selectionPending=true
  else select(id)
})
load()
</script>

<template>
  <section class="moderation-panel" aria-label="モデレーション">
    <div class="review-detail">
      <button type="button" :disabled="busy" @click="load">再読み込み</button>
      <p v-if="busy" role="status">読み込み・処理中です。</p>
      <p v-if="notice" :role="failed?'alert':'status'">{{ notice }}</p>
      <template v-if="review">
        <h2>{{ (selected?.band || review.record.band)['活動名'] }} · 版 {{ selected?.revision || review.record.revision }}</h2>
        <p>{{ statusLabel[selected?.status || review.record.status] }}<template v-if="!selected"> · {{ review.record.summary }}</template></p>
        <div v-if="selectedHistory===-1" class="review-actions">
          <template v-if="review.record.status==='pending'">
            <button type="button" class="approve-vote" :disabled="busy" @click="act('approve')">{{ actionLabels.approve }}</button>
            <button type="button" class="reject-vote" :disabled="busy" @click="act('reject')">{{ actionLabels.reject }}</button>
          </template>
          <button v-if="review.record.status==='rejected'&&review.canReopen" type="button" :disabled="busy" @click="act('reopen')">{{ actionLabels.reopen }}</button>
        </div>
        <details open>
          <summary>変更履歴</summary>
          <button type="button" :aria-pressed="selectedHistory===-1" @click="selectedHistory=-1">最新版と公開中の版</button>
          <ul><li v-for="(entry,index) in review.history" :key="index">
            <button type="button" :aria-pressed="selectedHistory===index" @click="selectedHistory=index">版 {{ entry.revision }} · {{ statusLabel[entry.status] || entry.status }} · {{ new Date(entry.at).toLocaleString('ja-JP') }}</button>
          </li></ul>
          <button type="button" :disabled="busy||review.page<=1" @click="select(selectedId,review.page-1)">前へ</button>
          <span> {{ review.page }} / {{ review.pages }} </span>
          <button type="button" :disabled="busy||review.page>=review.pages" @click="select(selectedId,review.page+1)">次へ</button>
        </details>
        <div class="diff-toolbar" role="group" :aria-label="t('moderationDiff.layout')">
          <button type="button" :aria-pressed="layout==='split'" @click="layout='split'">Split</button>
          <button type="button" :aria-pressed="layout==='stack'" @click="layout='stack'">Stack</button>
        </div>
        <section v-if="imageChanges.length" class="diff-section" aria-labelledby="moderation-images">
          <h3 id="moderation-images">{{ t('moderationDiff.images') }}</h3>
          <p>{{ t('moderationDiff.updated', {fields:imageChanges.join('、')}) }}</p>
          <div class="review-previews" :class="{stack:layout==='stack'}">
            <section v-for="entry in previews" :key="entry.side" class="media-preview">
              <h4>{{ entry.title }}</h4>
              <template v-if="entry.band">
                <BandImage v-if="entry.media.icon" class="review-icon" compact purpose="icon" :image="entry.media.icon" alt="アイコン"/>
                <BandVisual natural-photo :photo="entry.media.photo" :logo="entry.media.logo" :layout="entry.media.layout" :position="entry.media.position"/>
              </template>
              <p v-else>{{ t('moderationDiff.missingVersion') }}</p>
            </section>
          </div>
        </section>
        <section class="diff-section" aria-labelledby="moderation-text">
          <h3 id="moderation-text">{{ t('moderationDiff.text') }}</h3>
          <p v-if="!textChanges.length">{{ t('moderationDiff.noChanges') }}</p>
          <section v-for="row in textChanges" :key="row.key" class="diff-field">
            <h4>{{ labels[row.key] || row.key }}</h4>
            <div class="review-previews" :class="{stack:layout==='stack'}">
              <div class="diff-side removed">
                <div class="diff-side-label"><span aria-hidden="true">−</span> {{ t('moderationDiff.before') }}</div>
                <p class="db-multiline"><template v-for="(part,index) in row.removed" :key="index"><mark v-if="part.changed">{{ part.text }}</mark><template v-else>{{ part.text }}</template></template><span v-if="!row.removed.length">{{ t('moderationDiff.empty') }}</span></p>
              </div>
              <div class="diff-side added">
                <div class="diff-side-label"><span aria-hidden="true">+</span> {{ t('moderationDiff.after') }}</div>
                <p class="db-multiline"><template v-for="(part,index) in row.added" :key="index"><mark v-if="part.changed">{{ part.text }}</mark><template v-else>{{ part.text }}</template></template><span v-if="!row.added.length">{{ t('moderationDiff.empty') }}</span></p>
              </div>
            </div>
          </section>
        </section>
      </template>
      <p v-else-if="!busy&&!failed">一覧からバンドを選択してください。</p>
    </div>
  </section>
</template>

<style scoped>
.review-detail{min-width:0;min-height:0}
ul{list-style:none;padding:0}li{margin-block:6px}
button,input{font:inherit;border:1px solid var(--db-border-control);border-radius:var(--db-radius-control);padding:6px 10px;color:inherit;background:var(--db-surface-white)}
button:not(:disabled){cursor:pointer}button:disabled{opacity:.55}
button[aria-current=true],button[aria-pressed=true]{background:var(--db-control-hover)}
.review-actions{display:flex;gap:8px;flex-wrap:wrap}
.approve-vote{background:var(--db-review-approve);border-color:var(--db-review-approve);color:white}
.reject-vote{background:var(--db-review-reject);border-color:var(--db-review-reject);color:white}
.review-previews{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.review-previews>*{min-width:0;overflow-wrap:anywhere}.review-icon{width:64px;height:64px}
.diff-toolbar{display:flex;gap:6px;margin-block:16px}
.diff-section{margin-block:18px}
.diff-section h3,.diff-field h4,.media-preview h4{margin:0 0 8px}
.diff-field{margin-block:12px;padding:10px;border:1px solid var(--db-border-divider);border-radius:var(--db-radius-control)}
.review-previews.stack{grid-template-columns:minmax(0,1fr)}
.review-previews.stack .media-preview{box-sizing:border-box;width:min(100%,calc(var(--db-registration-preview-width) + 22px))}
.media-preview{padding:10px;border:1px solid var(--db-border-divider);border-radius:var(--db-radius-control)}
.diff-side{padding:8px 10px;background:var(--db-surface-muted);border-radius:var(--db-radius-control)}
.diff-side p{margin:4px 0 0}.diff-side-label{font-size:12px;font-weight:bold}
.diff-side mark{color:inherit;font-weight:700;padding:0}
.removed mark{background:#ffd7d5;text-decoration:line-through}
.added mark{background:#c8f3d3}

</style>
