<script setup lang="ts">
import uiLinks from '../config/ui-links.json'
import { t } from '../i18n/ui-text.mjs'
import { nextTick, ref } from 'vue'
import { useNativeDialog } from '../use-native-dialog'
import XAvatar from './XAvatar.vue'
import members from '../data/vrc-band-db-team.json'
import recruitment from '../data/vrc-band-db-recruitment.json'
import listingPolicy from '../data/vrc-band-db-listing-policy.json'
import PosterModal from './PosterModal.vue'

const { dialog, open, close, closeOutside } = useNativeDialog()
const posterModal = ref<InstanceType<typeof PosterModal> | null>(null)
const scrollArea = ref<HTMLElement | null>(null)
const listingPolicySection = ref<HTMLElement | null>(null)
const listingPolicyHeading = ref<HTMLElement | null>(null)
const groups = [...new Set(members.map(member => member.classification))]
async function openListingPolicy() {
  open()
  await nextTick()
  const element = scrollArea.value, section = listingPolicySection.value
  if (!element || !section) return
  listingPolicyHeading.value?.focus({ preventScroll: true })
  element.scrollTo({ top: Math.max(0, section.getBoundingClientRect().top - element.getBoundingClientRect().top + element.scrollTop - 24), behavior: 'instant' })
}
defineExpose({ openListingPolicy })
</script>

<template>
  <button class="team-trigger db-header-button db-header-button--muted db-header-button--icon-mobile" :aria-label="t('navigation.team')" :title="t('navigation.team')" @click="open"><svg class="team-trigger-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="9" cy="7" r="3"/><path d="M3 21v-3a6 6 0 0 1 12 0v3M16 4a3 3 0 0 1 0 6M17 14a5 5 0 0 1 4 5v2"/></svg><span class="team-trigger-label">{{ t('navigation.team') }}</span></button>
  <dialog ref="dialog" class="team-dialog db-modal-frame" aria-labelledby="team-title" @click="closeOutside">
    <div ref="scrollArea" class="team-scroll db-modal-scroll">
    <div class="team-heading"><h2 id="team-title">{{ t('navigation.team') }}</h2><button class="team-close" :aria-label="t('navigation.closeTeam')" @click="close"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button></div>
    <section v-for="group in groups" :key="group" class="team-group">
      <h3>{{ group }}</h3>
      <div class="team-members">
      <div v-for="(member, index) in members.filter(member => member.classification === group)" :key="`${group}-${index}`" class="team-member">
        <a class="team-avatar" :href="`https://x.com/${encodeURIComponent(member.twitterId)}`" target="_blank" rel="noopener noreferrer" :aria-label="`${member.name}のTwitter / X（@${member.twitterId}）を開く`">
          <XAvatar :twitter-id="member.twitterId"/>
        </a>
        <div><strong>{{ member.name }}</strong><p>@{{ member.twitterId }}</p></div>
      </div>
      </div>
    </section>
    <section ref="listingPolicySection" class="team-listing-policy" aria-labelledby="team-listing-policy-title">
      <h3 ref="listingPolicyHeading" id="team-listing-policy-title" tabindex="-1">{{ listingPolicy.title }}</h3>
      <p class="db-multiline">{{ listingPolicy.description }}</p>
      <div v-for="section in listingPolicy.sections" :key="section.title" class="listing-request">
        <h4>{{ section.title }}</h4>
        <p class="db-multiline">{{ section.message }}</p>
        <a :href="section.url" :target="section.url.startsWith('https:') ? '_blank' : undefined" rel="noopener noreferrer">{{ section.linkLabel }}</a>
      </div>
    </section>
    <section v-if="recruitment.positions.length" class="team-recruitment" aria-labelledby="team-recruitment-title">
      <h3 id="team-recruitment-title">{{ recruitment.title }}</h3>
      <ul><li v-for="(position, index) in recruitment.positions" :key="index">{{ position }}</li></ul>
      <p>{{ recruitment.message }}</p>
      <a class="recruitment-contact" :href="uiLinks.discord" target="_blank" rel="noopener noreferrer">{{ recruitment.contactLabel }}</a>
    </section>
    <section class="team-recruitment" aria-labelledby="team-poster-title">
      <h3 id="team-poster-title">{{ t('poster.title') }}</h3>
      <p class="db-multiline">{{ t('poster.message') }}</p>
      <button class="recruitment-contact" type="button" aria-haspopup="dialog" @click="posterModal?.open()">{{ t('poster.open') }}</button>
    </section>
    <p class="team-privacy"><a :href="uiLinks.privacy" target="_blank" rel="noopener noreferrer">プライバシー・外部送信について（別タブ）</a></p>
    </div>
  </dialog>
  <PosterModal ref="posterModal"/>
</template>

<style scoped>
.team-recruitment button.recruitment-contact{border:0;font:inherit;font-size:12px;cursor:pointer}.recruitment-contact:focus-visible{outline:3px solid var(--db-focus-ring);outline-offset:3px}
.team-privacy{border-top:1px solid var(--db-border-divider);padding-top:20px;margin-top:24px;font-size:13px}.team-privacy a{color:var(--db-link);text-decoration:underline;text-underline-offset:3px}

.team-listing-policy{border-top:1px solid var(--db-border-divider);margin-top:28px;padding-top:24px}.team-listing-policy h3{font-size:15px;margin:0 0 12px}.team-listing-policy .listing-request{margin-left:8px}.team-listing-policy h4{font-size:13px;margin:18px 0 8px}.team-listing-policy p{font-size:13px;line-height:1.8;margin:0 0 12px;overflow-wrap:anywhere;}.team-listing-policy a{display:inline-flex;align-items:center;justify-content:center;min-height:44px;max-width:100%;padding:10px 14px;border:1px solid var(--db-primary);border-radius:var(--db-radius-small);background:var(--db-primary);color:var(--db-surface-white);font-size:13px;line-height:1.5;text-align:center;text-decoration:none;overflow-wrap:anywhere}.team-listing-policy a:hover{background:var(--db-primary-hover);border-color:var(--db-primary-hover)}.team-listing-policy a:focus-visible{outline:3px solid var(--db-focus-ring);outline-offset:3px}

.team-recruitment{border-top:1px solid var(--db-border-divider);margin-top:28px;padding-top:24px}.team-recruitment h3{font-size:15px;margin:0 0 12px}.team-recruitment ul{display:flex;flex-wrap:wrap;gap:8px;list-style:none;padding:0;margin:0 0 16px}.team-recruitment li{border:1px solid var(--db-border-control);border-radius:var(--db-radius-tag);padding:5px 12px;font-size:12px}.team-recruitment p{font-size:13px;line-height:1.8;margin:0 0 18px;overflow-wrap:anywhere}.team-recruitment .recruitment-contact{display:inline-flex;align-items:center;gap:12px;background:var(--db-primary);color:var(--db-surface-white);text-decoration:none;border-radius:var(--db-radius-small);padding:10px 14px;font-size:12px}.recruitment-contact:hover{background:var(--db-primary-hover)}
.team-trigger{background:var(--db-surface-muted);color:var(--db-text);border:1px solid var(--db-border-control);white-space:nowrap}.team-dialog{position:fixed;inset:0;width:min(480px,calc(100vw - 32px));--db-modal-viewport-gap:48px;--db-modal-content-padding:24px;margin:auto;border:1px solid var(--db-border-input);border-radius:var(--db-radius-dialog);background:var(--db-surface);color:var(--db-text);box-shadow:0 12px 48px var(--db-modal-shadow)}.team-dialog::backdrop{background:var(--db-modal-backdrop)}.team-heading{display:flex;align-items:center;justify-content:space-between;gap:16px}.team-heading h2{margin:0;font-size:20px}.team-dialog .team-close{background:transparent;color:var(--db-text);display:grid;place-items:center;width:36px;height:36px;border:0;padding:6px}.team-close svg{width:24px;height:24px}.team-group{margin-top:24px}.team-group h3{margin:0 0 12px;font-size:13px;color:var(--db-text-secondary)}.team-members{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px 12px}.team-member{display:flex;align-items:center;gap:10px;min-width:0}.team-member>div{min-width:0;overflow-wrap:anywhere}.team-avatar{display:grid;place-items:center;width:48px;height:48px;flex-shrink:0;overflow:hidden;border-radius:var(--db-radius-circle);background:var(--db-control-hover);color:var(--db-text-control)}.team-avatar img{width:100%;height:100%;object-fit:cover}.team-avatar svg{width:40px;height:40px}.team-member strong{font-size:14px}.team-member p{margin:4px 0 0;color:var(--db-text-muted);font-size:12px}@media(max-width:760px){.team-trigger{}.team-dialog{--db-modal-content-padding:20px}}
.team-trigger-icon{display:none}@media(max-width:760px){.team-trigger{}.team-trigger-icon{display:block;width:20px;height:20px}.team-trigger-label{display:none}}
@media(max-width:400px){.team-members{gap:16px 10px}.team-member{flex-direction:column;align-items:flex-start;gap:8px}}
</style>
