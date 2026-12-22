<script setup lang="ts">
import { computed, onBeforeUnmount, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import BandWordmark from '../components/BandWordmark.vue'
import BandListLink from '../components/BandListLink.vue'
import BandRegistrationLink from '../components/BandRegistrationLink.vue'
import BandOptionalTags from '../components/BandOptionalTags.vue'
import RecruitmentTagStrip from '../components/RecruitmentTagStrip.vue'
import BandImage from '../components/BandImage.vue'
import BandContactAvatar from '../components/BandContactAvatar.vue'
import { bandAvatar, contactProfile } from '../band-avatar'
import { getFilterOptions } from '../band-filter.mjs'
import { loadRecruitmentSummaries } from '../band-recruitment'
import UiIcon from '../components/UiIcon.vue'
import { useNativeDialog } from '../use-native-dialog'
import settings from '../config/app-settings.json'
import defaultMemberParts from '../config/member-parts.json'
import { editor } from '../registration/schema'
import { previewAllowed } from '../band-events.mjs'
import { t } from '../i18n/ui-text.mjs'
import '../styles/vrc-band-db-theme.css'

type GenreTags = { subgenres?: string[]; attributes?: string[] }
type Band = GenreTags & Partial<Parameters<typeof bandAvatar>[0]> & {
  id: string; name: string; recruitingParts?: string[]; genres?: string[]; activeTime?: string
}
type Musician = GenreTags & { name: string; part?: string; parts?: string[]; schedule: string; description: string; referenceUrl: string; contactUrl?: string; mainGenres?: string[] }
const route = useRoute()
const router = useRouter()
const showMusicians = computed(() => route.query.view==='musicians')
const bands = ref<Band[]>([])
const summaries = ref(new Map<string,Awaited<ReturnType<typeof loadRecruitmentSummaries>>[number]>())
const summariesFailed = ref(false)
const musicians = ref<Musician[]>([])
const views = reactive({
  bands: { loaded: false, failed: false },
  musicians: { loaded: false, failed: false },
})
type DirectoryView = keyof typeof views
const activeView = computed<DirectoryView>(() => showMusicians.value ? 'musicians' : 'bands')
const pending = new Map<DirectoryView, AbortController>()
const loading = computed(() => !views[activeView.value].loaded && !views[activeView.value].failed)
const failed = computed(() => !views[activeView.value].loaded && views[activeView.value].failed)
const emptyFilters = () => ({ genres:'', recruitingParts:'', attributes:'' })
const filters = ref(emptyFilters())
const hasFilters = computed(() => Object.values(filters.value).some(Boolean))
const bandCards = computed(() => bands.value.map(band => {
  const summary = summaries.value.get(band.id)
  const recruitmentAttributes = summary?.attributes
  const avatar = bandAvatar({icon:band.icon||null,logo:band.logo||null,photo:band.photo||null,links:band.links||[],members:band.members})
  return { ...band, avatar, recruitmentAttributes, schedule:summary?.schedule||band.activeTime,
    attributes: [...new Set([...(band.attributes||[]), ...(recruitmentAttributes||[])])] }
}))
const musicianCards = computed(() => musicians.value.map(item => ({
  ...item, genres:item.mainGenres, recruitingParts:item.parts||(item.part?[item.part]:[]),
  contactProfile: contactProfile(item.contactUrl || ''),
})))
const profile = ref<typeof musicianCards.value[number] | null>(null)
const profileTagFields = computed(() => {
  const item = profile.value
  return ([
    { label: 'recruitment.part', tags: item?.recruitingParts ?? [] },
    { label: 'labels.mainGenre', tags: item?.mainGenres ?? [] },
    { label: 'labels.subGenre', tags: item?.subgenres ?? [] },
    { label: 'labels.attributes', tags: item?.attributes ?? [] },
  ] as const).filter(field => field.tags.length)
})
const { dialog, open, close, closeOutside } = useNativeDialog()
function openProfile(musician: typeof musicianCards.value[number], event: MouseEvent) {
  const trigger = (event.currentTarget as HTMLElement).querySelector<HTMLButtonElement>('.profile-details')
  if ((event.target as Element).closest('a')) return
  profile.value = musician
  trigger?.focus()
  open()
}
const options = computed(() => {
  const items = showMusicians.value ? musicianCards.value : bandCards.value
  const fields = [
    { key:'genres', label:'labels.mainGenre' },
    { key:'recruitingParts', label:showMusicians.value?'recruitment.part':'labels.recruitingParts' },
    { key:'attributes', label:'labels.attributes' },
  ] as const
  return fields.map(field=>({...field,values:getFilterOptions(items,field.key).sort((a,b)=>a.localeCompare(b,'ja'))}))
})
function matchesProfile(item: GenreTags, genres: string[] = [], parts: string[] = []) {
  const current = filters.value
  return (!current.genres || genres.includes(current.genres)) &&
    (!current.recruitingParts || parts.includes(current.recruitingParts)) &&
    (!current.attributes || item.attributes?.includes(current.attributes))
}
const visibleBands = computed(() => bandCards.value.filter(item=>matchesProfile(item,item.genres,item.recruitingParts)))
const visibleMusicians = computed(() => musicianCards.value.filter(item=>matchesProfile(item,item.genres,item.recruitingParts)))
watch(showMusicians, () => { filters.value = emptyFilters() })

async function refresh(view: DirectoryView) {
  if (pending.has(view)) return
  const controller = new AbortController()
  pending.set(view, controller)
  const state = views[view]
  state.failed = false
  try {
    const options = { signal: controller.signal, credentials: 'omit' as const }
    const musicianView = view === 'musicians'
    if (musicianView && previewAllowed(import.meta.env.MODE==='test')) {
      musicians.value = [
        {name:'参加希望テスト・あおい',parts:['ベース','シンセ'],schedule:'金・土曜の夜',description:'VRChatでライブに参加したいです。',referenceUrl:'https://example.com/performance',contactUrl:'https://x.com/example',mainGenres:['ロック','ジャズ／フュージョン'],subgenres:['オルタナティヴ'],attributes:['SYNCROOM環境必須','フルトラ']},
        {name:'参加希望テスト・そら',parts:['ドラム'],schedule:'',description:'',referenceUrl:'',mainGenres:['ポップ'],attributes:['初心者歓迎']},
        {name:'参加希望テスト・長い名前でアイコンと詳細ボタンの位置を確認するキーボーディスト',parts:['キーボード','コーラス'],schedule:'土曜の夜',description:'ロックや電子音楽を演奏します。',referenceUrl:'',mainGenres:['ロック','エレクトロニック／ダンス'],attributes:[]},
        {name:'参加希望テスト・ひなた',parts:['ボーカル','ギター'],schedule:'平日夜',description:'弾き語りからバンド編成まで参加できます。',referenceUrl:'',contactUrl:'https://x.com/example_music',mainGenres:['ポップ','フォーク／カントリー'],attributes:['初心者歓迎']},
        {name:'参加希望テスト・しずく',parts:['サックス'],schedule:'日曜午後',description:'セッションやインストのライブを希望します。',referenceUrl:'',mainGenres:['ジャズ／フュージョン'],attributes:[]},
        {
          name:'参加希望テスト・りつ',schedule:'不定期',
          parts:[...new Set([
            ...defaultMemberParts, 'パーカッション', 'チェロ', 'トランペット', 'フルート', 'マンドリン',
            'ウッドベース', 'アコーディオン', 'バンドネオン', 'グロッケンシュピール', 'アナログシンセサイザー',
            'スティールパン', 'エレクトリックヴァイオリン', 'カホン', 'ハンマーダルシマー', 'ヴィブラフォン',
            'コントラバスクラリネット', 'バリトンサックス', 'バスクラリネット', 'ユーフォニアム', 'チェンバロ',
          ])].slice(0,20),
          mainGenres:editor.defaults['メインジャンル'] ?? [],
          subgenres:Array.from({length:200}, (_, index) =>
            `表示テスト用サブジャンル・ジャズと電子音楽のクロスオーバー ${index+1}`),
          attributes:[
            'リアルライブ可能', '初心者歓迎', 'フルトラ', 'SYNCROOM環境必須', '作曲対応',
            '編曲対応', '譜面作成対応', '耳コピ対応', '即興演奏可能', 'コーラス対応',
            '録音対応', '配信ライブ参加可能', '機材持ち込み可能', 'オリジナル曲歓迎', 'コピー曲歓迎',
            'インスト編成歓迎', '海外イベント出演相談可', '複数の活動プラットフォームでの合同ライブに参加可能',
            '事前にデモ音源を共有してオンラインでアレンジを相談できます', '平日夜と週末のリハーサル日程を事前に調整できます',
          ],
          description:[
            'ロックやポップスを中心にドラムを演奏しています。曲に合わせてパーカッションも担当できます。VRChatでのライブやセッションに参加したいです。リアルライブも、場所や日程が合えば参加できます。',
            '普段は平日の夜に個人練習をしています。バンドで合わせる場合は、土日の午後か夜が比較的調整しやすいです。初回はお互いの好きな曲を持ち寄って、無理のないペースで練習できるとうれしいです。',
            'コピー曲とオリジナル曲のどちらにも興味があります。オリジナル曲では、デモを聴いて複数のリズムを試しながらアレンジを決めるのが好きです。未完成の曲でも、途中から一緒に考えられます。',
            '活動を始める前に、練習の頻度やライブの目標、演奏する曲の方向性を相談できればと思います。連絡の際は、予定している活動場所と好きな曲を教えてください。',
          ].join('\n\n'),
          referenceUrl:'',contactUrl:'https://example.com/contact',
        },
      ]
    } else if (musicianView) {
      const url = new URL('/api/recruitment/musicians', settings.vrcBandDb.registrationUrl)
      const response = await fetch(url, options)
      if (!response.ok) throw new Error()
      const data = await response.json()
      if (!Array.isArray(data.musicians)) throw new Error()
      if (!controller.signal.aborted) musicians.value = data.musicians
    } else {
      const [response, publicSummaries] = await Promise.all([
        fetch(`${import.meta.env.BASE_URL}data/vrc-bands.json`, options),
        loadRecruitmentSummaries(controller.signal).catch(() => null),
      ])
      if (!response.ok) throw new Error()
      const data: { bands: Band[] } = await response.json()
      if (!controller.signal.aborted) {
        bands.value = data.bands.filter(item => item.recruitingParts?.length)
        if (publicSummaries) {
          summaries.value = new Map(publicSummaries.map(item=>[item.bandId,item]))
          summariesFailed.value = false
        } else if (!state.loaded) {
          summariesFailed.value = true
        }
      }
    }
    if (!controller.signal.aborted) state.loaded = true
  } catch {
    if (!controller.signal.aborted) state.failed = true
  } finally {
    pending.delete(view)
  }
}

watch(activeView, view => { void refresh(view) }, { immediate: true })
void refresh(showMusicians.value ? 'bands' : 'musicians')
onBeforeUnmount(() => {
  for (const controller of pending.values()) controller.abort()
})
</script>

<template>
  <div class="band-db recruitment-directory">
    <header>
      <RouterLink :to="{name:'VRCBandDB'}" :aria-label="t('navigation.home')"><BandWordmark header/></RouterLink>
      <BandListLink/>
    </header>
    <main class="selectable-copy">
      <nav :aria-label="t('recruitment.directory')">
        <button type="button" :aria-pressed="!showMusicians" class="db-header-button db-header-button--muted" @click="router.push({name:'BandRecruitmentDirectory'})">{{ t('recruitment.recruitingBands') }}</button>
        <button type="button" :aria-pressed="showMusicians" class="db-header-button db-header-button--muted" @click="router.push({name:'BandRecruitmentDirectory',query:{view:'musicians'}})">{{ t('recruitment.availableMusicians') }}</button>
        <BandRegistrationLink icon-only/>
      </nav>
      <div v-if="!loading&&!failed" class="directory-filters">
        <label v-for="field in options" :key="field.key">
          {{ t(field.label) }}
          <select v-model="filters[field.key]" :disabled="!field.values.length">
            <option value="">{{ t('common.all') }}</option>
            <option v-for="value in field.values" :key="value">{{ value }}</option>
          </select>
        </label>
        <button type="button" class="directory-reset db-header-button db-header-button--muted"
          :disabled="!hasFilters" @click="filters=emptyFilters()">{{ t('common.resetAll') }}</button>
      </div>
      <p v-if="loading" role="status">{{ t('recruitment.loading') }}</p>
      <div v-else-if="failed" role="alert"><p>{{ t('recruitment.directoryError') }}</p><button class="db-header-button db-header-button--muted" type="button" @click="refresh(activeView)">{{ t('recruitment.retry') }}</button></div>
      <template v-else-if="showMusicians">
        <p v-if="!musicians.length">{{ t('recruitment.noAvailableMusicians') }}</p>
        <p v-else-if="!visibleMusicians.length">{{ t('recruitment.noMatchingProfiles') }}</p>
        <ul v-else class="cards musician-cards">
          <li v-for="(musician,index) in visibleMusicians" :key="index" class="card musician-card" @click="openProfile(musician, $event)">
            <div class="musician-card-heading">
              <BandContactAvatar :name="musician.name" :profile="musician.contactProfile"/>
              <h2>{{ musician.name }}</h2>
              <button type="button" class="profile-details"
                :aria-label="t('recruitment.profileDetails', { name: musician.name })"
                aria-haspopup="dialog"/>
            </div>
            <RecruitmentTagStrip :title="t('recruitment.part')" :tags="musician.recruitingParts"/>
            <RecruitmentTagStrip :title="t('labels.mainGenre')" :tags="musician.mainGenres||[]"/>
            <p v-if="musician.description" class="musician-comment db-multiline">{{ musician.description }}</p>
          </li>
        </ul>
      </template>
      <template v-else>
        <div v-if="summariesFailed" role="status" class="summary-status">
          {{ t('recruitment.loadError') }} <button type="button" class="db-header-button db-header-button--muted" @click="refresh('bands')">{{ t('recruitment.retry') }}</button>
        </div>
        <p v-if="!bands.length">{{ t('recruitment.noRecruitingBands') }}</p>
        <p v-else-if="!visibleBands.length">{{ t('recruitment.noMatchingProfiles') }}</p>
        <ul v-else class="cards">
          <li v-for="band in visibleBands" :key="band.id" class="card">
            <div class="band-card-heading">
              <h2><RouterLink class="card-name" :to="{name:'VRCBandDB',query:{band:band.id}}">
                <BandImage class="card-avatar" :image="band.avatar" purpose="icon" alt=""/>
                <span class="band-card-name">{{ band.name }}</span>
              </RouterLink></h2>
              <RouterLink v-if="band.recruitmentAttributes" :to="{name:'BandRecruitmentDetail',params:{bandId:band.id}}"
                class="db-header-button db-header-button--muted">{{ t('recruitment.detail') }}</RouterLink>
            </div>
            <dl class="card-fields">
              <div>
                <dt>{{ t('labels.recruitingParts') }}</dt>
                <dd><BandOptionalTags :title="t('labels.recruitingParts')" :tags="band.recruitingParts||[]" :show-heading="false"/></dd>
              </div>
              <div v-if="band.genres?.length||band.subgenres?.length">
                <dt>{{ t('recruitment.genre') }}</dt>
                <dd><BandOptionalTags :title="t('recruitment.genre')" :tags="[...new Set([...(band.genres||[]),...(band.subgenres||[])])]" :show-heading="false"/></dd>
              </div>
              <div v-if="band.recruitmentAttributes?.length">
                <dt>{{ t('recruitment.recruitmentAttributes') }}</dt>
                <dd><BandOptionalTags :title="t('recruitment.recruitmentAttributes')" :tags="band.recruitmentAttributes" :show-heading="false"/></dd>
              </div>
              <div v-if="band.schedule">
                <dt>{{ t('labels.activeHours') }}</dt>
                <dd class="db-multiline">{{ band.schedule }}</dd>
              </div>
            </dl>
          </li>
        </ul>
      </template>
      <dialog ref="dialog" class="profile-dialog db-modal-frame" aria-labelledby="musician-profile-title" @click="closeOutside">
        <div class="db-modal-scroll">
          <button type="button" class="db-modal-close profile-close"
            :aria-label="t('common.close')" autofocus @click="close"><UiIcon name="close"/></button>
          <template v-if="profile">
            <h2 id="musician-profile-title" class="card-name">
              <BandContactAvatar :name="profile.name" :profile="profile.contactProfile"/>
              {{ profile.name }}
            </h2>
            <dl v-if="profileTagFields.length||profile.schedule||profile.description" class="card-fields">
              <div v-for="field in profileTagFields" :key="field.label">
                <dt>{{ t(field.label) }}</dt>
                <dd><BandOptionalTags :title="t(field.label)" :tags="field.tags" :show-heading="false"/></dd>
              </div>
              <div v-if="profile.schedule"><dt>{{ t('labels.activeHours') }}</dt><dd class="db-multiline">{{ profile.schedule }}</dd></div>
              <div v-if="profile.description"><dt>{{ t('labels.comment') }}</dt><dd class="db-multiline">{{ profile.description }}</dd></div>
            </dl>
            <div v-if="profile.referenceUrl||profile.contactUrl" class="media-links">
              <a v-if="profile.referenceUrl" :href="profile.referenceUrl" class="db-header-button db-header-button--muted" target="_blank" rel="noopener noreferrer">{{ t('recruitment.referenceUrl') }} <UiIcon/></a>
              <a v-if="profile.contactUrl" :href="profile.contactUrl" class="db-header-button db-header-button--muted" target="_blank" rel="noopener noreferrer">{{ t('recruitment.contactUrl') }} <UiIcon/></a>
            </div>
          </template>
        </div>
      </dialog>
    </main>
  </div>
</template>

<style scoped>
:global(html:has(.recruitment-directory)){scrollbar-gutter:stable}
.recruitment-directory{min-height:100vh;background:var(--db-background);color:var(--db-text);line-height:1.7}
header{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:16px max(20px,calc((100vw - 900px)/2));border-bottom:1px solid var(--db-border-divider);background:var(--db-header-background)}
main{max-width:900px;margin:auto;padding:24px 20px 56px}
nav,.media-links{display:flex;gap:8px}
.media-links{flex-wrap:wrap}
.recruitment-directory .selectable-copy :is(button, a.db-header-button),
.recruitment-directory .selectable-copy :is(button, a.db-header-button) *{
  -webkit-user-select:none;
  user-select:none;
}
.recruitment-directory nav button.db-header-button{
  flex:1 1 0;
  min-width:0;
  height:auto;
  padding:6px clamp(4px, 2vw, 12px);
  white-space:normal;
  overflow-wrap:anywhere;
  line-height:1.3;
}
.recruitment-directory nav button[aria-pressed=true]{background:var(--db-primary);color:var(--db-surface-white)}
.directory-filters{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin:16px 0}
.directory-filters label{display:grid;min-width:0;gap:4px;font-size:13px}
.directory-filters select{box-sizing:border-box;width:100%;min-width:0;height:var(--db-header-button-height);padding:8px 10px;font:inherit;color:var(--db-text);background:var(--db-surface-white);border:1px solid var(--db-border-input);border-radius:var(--db-radius-control)}
.directory-reset{align-self:end;justify-self:stretch}
.directory-reset:disabled{opacity:.55;cursor:default}
@media(max-width:600px){.directory-filters{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:360px){.directory-filters{grid-template-columns:minmax(0,1fr)}}
.cards{list-style:none;padding:0;display:grid;grid-template-columns:minmax(0,1fr);gap:12px}
.card{padding:18px;border:1px solid var(--db-border-divider);border-radius:var(--db-radius-dialog);background:var(--db-surface-white);overflow-wrap:anywhere}
.card h2{margin:0 0 8px;font-size:17px}
.card-name{display:flex;align-items:center;gap:10px}
.card-avatar{width:42px;height:42px;flex:0 0 42px;border-radius:var(--db-radius-circle)}
.musician-cards{grid-template-columns:repeat(3,minmax(0,1fr))}
@media(max-width:680px){.musician-cards{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:440px){.musician-cards{grid-template-columns:minmax(0,1fr)}}
.musician-card{position:relative;display:flex;flex-direction:column;align-items:flex-start}
.musician-card-heading{display:flex;align-items:center;gap:8px;width:100%}
.musician-card .musician-card-heading h2{
  flex:1;
  min-width:0;
  margin:0;
  font-size:13px;
  line-height:1.2;
  display:-webkit-box;
  -webkit-box-orient:vertical;
  -webkit-line-clamp:2;
  overflow:hidden;
}
.musician-comment{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;overflow:hidden;font-size:13px}
.profile-details{position:absolute;inset:0;width:100%;height:100%;padding:0;border:0;border-radius:inherit;background:transparent;cursor:pointer}
.profile-details:focus-visible{outline:3px solid var(--db-focus-ring);outline-offset:2px}
.musician-card-heading a.contact-avatar{position:relative;z-index:1}
@media(hover:hover){.musician-card:has(.profile-details:hover){border-color:var(--db-primary)}}
.profile-dialog{width:min(560px,calc(100vw - 24px));border:1px solid var(--db-border-control);border-radius:var(--db-radius-dialog);background:var(--db-surface-white);color:var(--db-text);overflow-wrap:anywhere}
.profile-dialog::backdrop{background:#0007}
.profile-dialog h2{margin:0 44px 16px 0}
.profile-close{float:right}
.card-avatar :deep(img){object-fit:cover}
.card h2 a{color:var(--db-link)}
.summary-status{display:flex;align-items:center;flex-wrap:wrap;gap:8px}
.band-card-heading{display:flex;align-items:flex-start;justify-content:space-between;gap:8px}
.band-card-heading h2{flex:1;min-width:0;margin:0}
.band-card-heading>.db-header-button{flex:none}
.band-card-heading .card-avatar{align-self:flex-start}
.band-card-name{min-width:0;overflow-wrap:anywhere}
.card-fields{display:grid;gap:10px;margin:12px 0 0}
.card-fields dt{font-weight:700;font-size:12px;margin-bottom:4px}
.card-fields dd{margin:0;font-size:13px}
.card-fields + .media-links{margin-top:12px}
.card :deep(.chips),.profile-dialog :deep(.chips){margin-top:0}
</style>
