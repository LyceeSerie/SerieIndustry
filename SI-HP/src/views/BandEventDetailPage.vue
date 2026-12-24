<script setup lang="ts">
import uiLinks from '../config/ui-links.json';
import { t } from '../i18n/ui-text.mjs';
import UiIcon from '../components/UiIcon.vue';
import '../styles/vrc-band-db-theme.css';
import { computed, onUnmounted, ref, watch } from 'vue';
import { googleCalendarUrl, calendarIcs } from '../event-calendar-export';
import { useRoute } from 'vue-router';
import { activeEvents, japanDate, previewAllowed } from '../band-events.mjs';
import { useLiveEvents } from '../use-live-events';
import { formatDateTime } from '../date-format.mjs';
import { useEventClock } from '../use-event-clock';
import BandOptionalTags from '../components/BandOptionalTags.vue'
import EventVenue from '../components/EventVenue.vue';
import settings from '../config/app-settings.json';
import brandIcon from '../assets/VBDLogo.png';
import BandWordmark from '../components/BandWordmark.vue';
const route = useRoute();
const localPreview = previewAllowed(import.meta.env.MODE === 'test');
const enabled = localPreview || settings.vrcBandDb.liveEvents.enabled;
const { events, loading, error, refresh } = useLiveEvents(() => ({
    enabled, localPreview, sheetCsvUrl: settings.vrcBandDb.liveEvents.sheetCsvUrl
}));
const now = useEventClock();
const event = computed(() => (route.query.ended === '1' ? events.value : activeEvents(events.value, now.value)).find(item => item.id === route.params.eventId));
const ended = computed(() => events.value.some(item => item.id === route.params.eventId && new Date(item.endsAt).getTime() <= now.value));
const backUrl = computed(() => {
    const query = new URLSearchParams();
    for (const key of ['day', 'view', 'places', 'ended', 'attribute'])
        if (typeof route.query[key] === 'string')
            query.set(key, route.query[key] as string);
    if (!query.has('day'))
        query.set('day', event.value ? japanDate(new Date(Math.max(now.value, new Date(event.value.startsAt).getTime()))) : japanDate(new Date(now.value)));
    return '/#/VRCBandDB/events?' + query;
});
const calendarPageUrl = computed(() => event.value ? new URL(`/#/VRCBandDB/events/${encodeURIComponent(event.value.id)}${ended.value ? '?ended=1' : ''}`, location.origin).href : '');
const googleUrl = computed(() => event.value ? googleCalendarUrl(event.value, calendarPageUrl.value) : '');
const icsUrl = ref('');
function clearIcs() { if (icsUrl.value) URL.revokeObjectURL(icsUrl.value); icsUrl.value = ''; }
watch([event, calendarPageUrl], () => {
    clearIcs();
    if (event.value) icsUrl.value = URL.createObjectURL(new Blob([calendarIcs(event.value, calendarPageUrl.value)], { type: 'text/calendar;charset=utf-8' }));
}, { immediate: true });
onUnmounted(clearIcs);
const when = (value: string) => formatDateTime(value, 'eventDetail');
watch(event, value => {
    document.title = value ? value.title + '｜VRC Band DB' : 'イベント詳細｜VRC Band DB';
}, { immediate: true });
</script>
<template>
 <div class="band-db event-detail"><header><a class="brand" :href="uiLinks.bandHome"><img :src="brandIcon" width="42" height="42" alt=""><BandWordmark header/></a><a :href="backUrl">カレンダーへ</a></header>
 <main class="selectable-copy"><a class="back-link" :href="backUrl">‹ イベントカレンダーに戻る</a><p v-if="localPreview" class="preview-note">ローカル確認用・架空データ</p>
 <p v-if="!enabled">イベント詳細は現在ローカルで確認中です。</p><p v-else-if="loading" role="status">{{ t('calendar.loading') }}</p><div v-else-if="error" role="alert"><p>{{ error }}</p><button type="button" @click="refresh">{{ t('common.refresh') }}</button></div>
 <article v-else-if="event" class="detail-card"><div class="meta"><span class="place">{{ event.place }}</span><span v-if="!event.ownerBandId">{{ t('calendar.unlinked') }}</span><span v-if="ended" class="ended-badge">{{ t('calendar.ended') }}</span></div><h1>{{ event.title }}</h1><p v-if="event.subtitle" class="event-subtitle db-multiline">{{ event.subtitle }}</p>
 <dl><div><dt>{{ t('labels.startsAt') }}</dt><dd><time :datetime="event.startsAt">{{ when(event.startsAt) }}</time></dd></div><div><dt>{{ t('labels.endsAt') }}</dt><dd><time :datetime="event.endsAt">{{ when(event.endsAt) }}</time><p class="timezone">{{ t('calendar.timezone') }}</p></dd></div><div><dt>{{ t('labels.format') }}</dt><dd>{{ event.place }}</dd></div><div v-if="event.venueName"><dt>{{ t('labels.venue') }}</dt><dd><EventVenue :name="event.venueName" :url="event.venueUrl"/></dd></div></dl><BandOptionalTags :title="t('labels.attributes')" :tags="event.attributes||[]" :show-heading="false"/>
 <section v-if="event.participants.length"><h2>{{ t('labels.participants') }}</h2><div class="participants"><template v-for="(participant,index) in event.participants" :key="index"><a v-if="participant.bandId" :href="`/#/VRCBandDB?band=${encodeURIComponent(participant.bandId)}`">{{ participant.name }} <UiIcon/></a><span v-else>{{ participant.name }} <small>{{ t('common.unregistered') }}</small></span></template></div></section>
 <p v-else class="muted">{{ t('calendar.noParticipants') }}</p>
 <section class="calendar-export"><h2>{{ t('calendar.addToCalendar') }}</h2><div class="calendar-export-actions"><a :href="googleUrl" target="_blank" rel="noopener noreferrer">{{ t('calendar.addGoogle') }} <UiIcon/></a><a :href="icsUrl" :download="`vrc-band-db-${encodeURIComponent(event.id)}.ics`">{{ t('calendar.addApple') }}</a></div><p class="muted">{{ t('calendar.exportNote') }}</p></section>
 </article><p v-else role="status">{{ ended?'このイベントは終了しました。':'イベントが見つかりません。削除された可能性があります。' }}</p>
 </main></div>
</template>
<style scoped>
.calendar-export{margin-top:28px;padding-top:4px;border-top:1px solid var(--db-border-divider)}.calendar-export-actions{display:flex;flex-wrap:wrap;gap:10px}.calendar-export-actions a{display:inline-flex;align-items:center;gap:6px;padding:9px 14px;border:1px solid var(--db-border-control);border-radius:var(--db-radius-control);background:var(--db-surface-muted);font-size:13px;text-decoration:none}.calendar-export-actions a:hover{background:var(--db-control-hover)}
.event-subtitle{margin:-12px 0 28px;font-size:15px;line-height:1.9;overflow-wrap:anywhere;color:var(--db-text-secondary)}

.event-detail{min-height:100vh;background:var(--db-background);color:var(--db-text);font-family:Arial,'Yu Gothic',sans-serif;line-height:1.7}.event-detail *{box-sizing:border-box}header{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:18px max(20px,calc((100vw - 1000px)/2));border-bottom:1px solid var(--db-border-control);background:var(--db-header-background)}header>a:last-child{font-size:13px}.brand{display:flex;align-items:center;gap:10px;font-size:20px;font-weight:900;text-decoration:none;color:var(--db-logo-color);white-space:nowrap}.brand b{color:var(--db-logo-accent)}main{max-width:850px;margin:auto;padding:28px 24px 70px}a{color:var(--db-link)}.back-link{display:inline-block;font-size:13px;margin-bottom:20px}.preview-note{font-size:12px;color:var(--db-text-muted)}.detail-card{padding:32px;border:1px solid var(--db-border-control);border-radius:var(--db-radius-dialog);background:var(--db-surface-white)}h1{font-size:clamp(23px,4vw,32px);line-height:1.45;margin:20px 0 30px;overflow-wrap:anywhere}.meta{display:flex;gap:12px;align-items:center;font-size:12px}.place{border-radius:var(--db-radius-pill);padding:4px 12px;background:var(--db-primary);color:var(--db-surface-white)}dl>div{display:grid;grid-template-columns:90px 1fr;gap:16px;margin:16px 0}dt{font-size:12px;color:var(--db-text-muted)}dd{margin:0;font-size:15px}.ended-badge{border:1px solid var(--db-border-control);border-radius:var(--db-radius-pill);padding:2px 10px;color:var(--db-text-muted)}.timezone{margin:2px 0 0}.timezone,.muted{font-size:12px;color:var(--db-text-muted)}h2{font-size:15px;margin-top:32px}.participants{display:flex;flex-wrap:wrap;gap:10px}.participants>a,.participants>span{border:1px solid var(--db-border-control);border-radius:var(--db-radius-pill);padding:9px 15px;font-size:14px;text-decoration:none}.participants a:hover{background:var(--db-control-hover)}small{font-size:10px;color:var(--db-text-muted)}button{padding:8px 12px;border:1px solid var(--db-border-control);border-radius:var(--db-radius-small);background:var(--db-surface-white);color:var(--db-text);cursor:pointer}a:focus-visible,button:focus-visible{outline:3px solid var(--db-focus-ring);outline-offset:2px}@media(max-width:600px){header{padding:12px 16px}.brand{font-size:16px}.brand>img:first-child{width:32px;height:32px}main{padding:22px 16px 50px}.detail-card{padding:22px 18px}dl>div{grid-template-columns:1fr;gap:3px}}
</style>
