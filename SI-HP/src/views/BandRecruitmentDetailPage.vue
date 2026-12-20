<script setup lang="ts">
import { ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import BandWordmark from '../components/BandWordmark.vue'
import BandOptionalTags from '../components/BandOptionalTags.vue'
import UiIcon from '../components/UiIcon.vue'
import { loadPublicRecruitment } from '../band-recruitment'
import { t } from '../i18n/ui-text.mjs'
import '../styles/vrc-band-db-theme.css'

type Band = { id: string; name: string; recruitingParts?: string[] }
const route = useRoute()
const band = ref<Band>()
const listing = ref<Awaited<ReturnType<typeof loadPublicRecruitment>>[number]>()
const loading = ref(false)
const failed = ref(false)
const attempt = ref(0)

watch([() => route.params.bandId, attempt], async ([id], _, onCleanup) => {
  const controller = new AbortController()
  onCleanup(() => controller.abort())
  band.value = undefined
  listing.value = undefined
  failed.value = false
  loading.value = true
  try {
    const options = { signal: controller.signal, credentials: 'omit' as const }
    const response = await fetch(`${import.meta.env.BASE_URL}data/vrc-bands.json`, options)
    if (!response.ok) throw Error()
    const data: { bands: Band[] } = await response.json()
    if (controller.signal.aborted) return
    band.value = data.bands.find(item => item.id === id)
    if (!band.value) return
    document.title = `${band.value.name}｜${t('recruitment.detailTitle')}｜${t('brand.name')}`
    const details = await loadPublicRecruitment(band.value.id, controller.signal)
    if (!controller.signal.aborted) listing.value = details[0]
  } catch {
    if (!controller.signal.aborted) failed.value = true
  } finally {
    if (!controller.signal.aborted) loading.value = false
  }
}, { immediate: true })
</script>

<template>
  <div class="band-db recruitment-detail">
    <header><RouterLink :to="{name:'VRCBandDB'}"><BandWordmark header/></RouterLink></header>
    <main class="selectable-copy">
      <RouterLink v-if="typeof route.params.bandId==='string'" :to="{name:'VRCBandDB',query:{band:route.params.bandId}}">
        {{ t('recruitment.backToBand') }}
      </RouterLink>
      <h1 v-if="band">{{ band.name }}</h1>
      <p v-if="loading" role="status">{{ t('recruitment.loading') }}</p>
      <div v-else-if="failed" role="alert">
        <p>{{ t('recruitment.loadError') }}</p>
        <button type="button" class="db-header-button" @click="attempt++">{{ t('recruitment.retry') }}</button>
      </div>
      <p v-else-if="!band">{{ t('recruitment.bandNotFound') }}</p>
      <p v-else-if="!listing">{{ t('recruitment.noListings') }}</p>
      <article v-if="listing||band?.recruitingParts?.length">
        <dl class="recruitment-fields">
          <div v-if="band?.recruitingParts?.length">
            <dt>{{ t('labels.recruitingParts') }}</dt>
            <dd><BandOptionalTags :title="t('labels.recruitingParts')" :tags="band.recruitingParts" :show-heading="false"/></dd>
          </div>
          <div v-if="listing?.comment"><dt>{{ t('recruitment.comment') }}</dt><dd class="db-multiline">{{ listing.comment }}</dd></div>
          <template v-for="key in (['requirements','welcome'] as const)" :key="key">
            <div v-if="listing?.[key].length">
              <dt>{{ t(`recruitment.${key}`) }}</dt>
              <dd><BandOptionalTags :title="t(`recruitment.${key}`)" :tags="listing[key]" :show-heading="false"/></dd>
            </div>
          </template>
          <div v-if="listing?.schedule"><dt>{{ t('recruitment.schedule') }}</dt><dd class="db-multiline">{{ listing.schedule }}</dd></div>
          <div v-if="listing?.deadline"><dt>{{ t('recruitment.deadline') }}</dt><dd>{{ listing.deadline }}</dd></div>
        </dl>
        <a v-if="listing?.contactUrl" class="db-header-button db-header-button--muted" :href="listing.contactUrl"
          target="_blank" rel="noopener noreferrer" :aria-label="t('common.openNewTab',{label:t('recruitment.contactUrl')})">{{ t('recruitment.contactUrl') }} <UiIcon/></a>
      </article>
    </main>
  </div>
</template>

<style scoped>
.recruitment-detail{min-height:100vh;background:var(--db-background);color:var(--db-text);line-height:1.7}
header{padding:16px max(20px,calc((100vw - 900px)/2));border-bottom:1px solid var(--db-border-divider);background:var(--db-header-background)}
main{max-width:800px;margin:auto;padding:24px 20px 56px}
a{color:var(--db-link)}
h1{font-size:clamp(20px,3vw,24px);line-height:1.4;overflow-wrap:anywhere}
article{overflow-wrap:anywhere;margin-top:20px;padding:clamp(16px,4vw,28px);border:1px solid var(--db-border-divider);border-radius:var(--db-radius-dialog);background:var(--db-surface-white)}
.recruitment-fields{display:grid;gap:16px;margin:0;font-size:13px;color:var(--db-text)}
.recruitment-fields:empty{display:none}
.recruitment-fields>div{display:grid;gap:4px}
.recruitment-fields dt{font-weight:700}
.recruitment-fields dd{margin:0}
.recruitment-fields :deep(.chips){margin:0}
.recruitment-fields :deep(.chips span){font-size:inherit}
.recruitment-fields:not(:empty)+a{margin-top:16px}
</style>
