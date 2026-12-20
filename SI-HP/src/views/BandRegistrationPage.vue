<script setup lang="ts">
import { t } from '../i18n/ui-text.mjs';
import uiLinks from '../config/ui-links.json';
import UiIcon from '../components/UiIcon.vue';
import BandWordmark from '../components/BandWordmark.vue';
import RegistrationIntro from '../components/RegistrationIntro.vue';
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue';
import { editor as C, readingKey, imageKeys, labels, sections } from '../registration/schema';
import terms from 'virtual:registration-terms';
import LiveEventEditor from '../components/LiveEventEditor.vue';
import RecruitmentRegistration from '../components/RecruitmentRegistration.vue';
import BandImage from '../components/BandImage.vue';
import SuggestionInput from '../components/SuggestionInput.vue';
import { registrationSuggestions } from '../registration/suggestions.mjs';
import defaultMemberParts from '../config/member-parts.json';
import { bandAvatar } from '../band-avatar';
import BandVisual from '../components/BandVisual.vue';
import BandVideo from '../components/BandVideo.vue';
import FileUploadButton from '../components/FileUploadButton.vue';
import BandModeration from '../components/BandModeration.vue';
import ImageCropDialog from '../components/ImageCropDialog.vue';
import { cropField, readCrops, withCrop, type ImageCrop } from '../image-crop';
import LogoPosition from '../../../automation/discord/shared/logo-position.mjs';
import { bandImage, logoPosition, validReading, validEnglish } from '../band-media.mjs';
import { useBandOwnership } from '../registration/use-band-ownership';
import { imageLinkWarning } from '../registration/image-link-warning';
import { useImageUpload } from '../registration/use-image-upload';
import { usePortalClient } from '../registration/use-portal-client';
import { draftStore, clearSessionDrafts, editableDraft } from '../registration/session-drafts';
import { hasDuplicateSavedBand, makeDraft, outputDraft, restoreDraftContent, serializeDraft } from '../registration/drafts';
import type { Band, Draft, Me, PreviewWindow } from '../registration/types';
const preview = window as PreviewWindow;
const local = ['127.0.0.1', 'localhost', '[::1]'].includes(location.hostname) && !!preview.VBD_PREVIEW_API;
const loginEntry = ref((local && new URLSearchParams(location.search).get('start') !== '1') || preview.VBD_LOGIN_ENTRY === true);
function openPreviewEditor() {
    if (!local) return;
    loginEntry.value = false;
    void load();
}
const drafts = ref<Draft[]>([]);
const fieldChoices = ref<Record<string,string[]>>({...C.defaults});
const partChoices = ref<string[]>([...defaultMemberParts]);
function makeFormDraft(band:Band,meta:Partial<Draft>={}){return makeDraft(band,meta,fieldChoices.value)}
const active = ref(0);
const linkTemplate = ref('other');
const linkTemplateChoices = C.Links.templates;
const admin = ref(false);
const canModerate = ref(false);
const editorScroll = ref<HTMLElement>();
watch(() => active.value, () => { if (admin.value) editorScroll.value?.scrollTo({top:0}); });
const loaded = ref(false);
const busy = ref(false);
const dirty = ref(false);
const notice = ref('');
const error = ref(false);
const consentRequired = ref(true);
const accepted = ref(false);
const current = computed(() => drafts.value[active.value]);
const canManage = ref(false);
const requestedMode = ref(sessionStorage.getItem('vbd-portal-mode') === 'user' ? 'user' : 'admin');
const { api, csrf, roleBlockedUntil, roleLimitMessage } = usePortalClient(local ? preview.VBD_PREVIEW_API : undefined);
async function openPersonalMode() {
    if (busy.value)
        return;
    if (dirty.value && !confirm('未保存の入力があります。破棄して個人用に切り替えますか？'))
        return;
    recoveryStore?.clear();
    busy.value = true;
    const previous = requestedMode.value;
    requestedMode.value = 'user';
    try {
        if (await load())
            sessionStorage.setItem('vbd-portal-mode', 'user');
        else
            requestedMode.value = previous;
    }
    finally {
        busy.value = false;
    }
}
const editorTab = ref('band');
const recruitmentDirty = ref(false);
const musicianProfileDirty = ref(false);
const profileSubgenres = ref<string[]>([]);
const profileAttributeSuggestions = ref<string[]>([]);
const recruitmentLoaded = ref(false);
const recruitmentEditor = ref<InstanceType<typeof RecruitmentRegistration>>();
const recruitmentDisclosure = ref<HTMLDetailsElement>();
const bandForm = ref<HTMLFormElement>();
const reviewQuery = new URLSearchParams(location.search);
const linkedReviewId = reviewQuery.get('tab')==='moderation' ? reviewQuery.get('registrationId')||'' : '';
const linkedReviewRevision = linkedReviewId ? Number(reviewQuery.get('revision'))||undefined : undefined;
const moderationOnlyId = ref('');
const moderationRecords = ref<{id:string;name:string}[]>([]);
const extraModerationRecords = computed(() => {
    const ids = new Set(drafts.value.map(draft=>draft.id));
    return moderationRecords.value.filter(record=>!ids.has(record.id));
});
function selectDraft(index:number) {
    if (editorTab.value === 'profile') editorTab.value = 'band';
    moderationOnlyId.value = '';
    active.value = index;
}
const eventsEnabled = ref(false);
const loggingOut = ref(false);
const loginId = ref('');
const canEditRecruitment = computed(() => !!current.value?.id && current.value.status !== 'deleted' &&
  (!admin.value || current.value.ownerUserIds?.includes(loginId.value)));
function recruitmentRecoveryKey(bandId: string) {
    return `${local?'test':'live'}:${loginId.value}:recruitment:${bandId}`;
}
watch([() => current.value?.id, canEditRecruitment, loginId], ([bandId,allowed]) => {
    recruitmentLoaded.value = !!(bandId && allowed && draftStore(sessionStorage, recruitmentRecoveryKey(bandId)).read());
    recruitmentDirty.value = false;
});
const { ownerInput, ownerSearch, registeredUsers, matchingUsers, validOwner, ownerLabel, transferOwnership } = useBandOwnership({
    current, admin, busy, dirty, local, api, message
});
function sourceLabel(draft: Draft) {
    return !draft.id ? '運営登録予定' : ({
        admin: '運営登録', user: '本人登録', form: 'フォーム登録'
    }[draft.registrationSource || 'form'] || '登録元不明');
}
const draftMenu = ref<{
    draft: Draft;
    x: number;
    y: number;
} | null>(null);
const menuElement = ref<HTMLElement>();
const readingWarning = computed(() => !!current.value && !validReading(current.value.band[readingKey]));
const englishWarning = computed(() => !!current.value && !validEnglish(current.value.band['活動名（英語）']));
const fieldWarning = (key: string) => key === readingKey && readingWarning.value ? 'ひらがな・カタカナで入力してください。' : key === '活動名（英語）' && englishWarning.value ? '英語で入力してください。' : '';
const requiredFields = computed(() => admin.value ? ['活動名'] : C.required);
let serverVersion = '';
const limits = ref<Me['limits']>({});
const baselines = new WeakMap<object, string>();
type Recovery = { entries: { id?:string; revision?:number; content:Pick<Draft,'band'|'tags'|'extras'|'members'|'links'> }[]; active:number; tab:string };
let recoveryStore: ReturnType<typeof draftStore> | undefined;
let restoring = false;
function persistDrafts() {
    if (!loaded.value || restoring || !recoveryStore) return;
    const entries = drafts.value.filter(draft => baselines.get(draft) !== draftText(draft)).map(draft => ({id:draft.id,revision:draft.revision,content:editableDraft(draft)}));
    if (entries.length) {
        if (!recoveryStore.write({entries,active:active.value,tab:editorTab.value})) message('一時保存できませんでした。画面を閉じる前に登録・変更を保存してください。',true);
    } else recoveryStore.clear();
}
const draftText = (draft: Draft) => JSON.stringify([draft.band, draft.tags, draft.extras, draft.members, draft.links]);
function refreshDirty() {
    dirty.value = drafts.value.some(draft => baselines.get(draft) !== draftText(draft));
}
function output(draft: Draft): Band {
    if (local && preview.VBD_PREVIEW_OUTPUT)
        return preview.VBD_PREVIEW_OUTPUT(C, serializeDraft(draft), { admin: admin.value });
    return outputDraft(draft, admin.value);
}
function message(text: string, isError = false) {
    notice.value = text;
    error.value = isError;
}
async function load() {
    try {
        restoring = true;
        const data: Me = await api('/api/me?mode=' + requestedMode.value + (linkedReviewId?'&moderation=1':''));
        csrf.value = data.csrf;
        const suggestions=registrationSuggestions([...(data.suggestionBands||[]),...data.records.map(record=>record.band)]);
        const publicChoices = registrationSuggestions(data.suggestionBands || []).choices;
        profileSubgenres.value = publicChoices['サブジャンル'] || [];
        profileAttributeSuggestions.value = [...(C.defaults['属性']||[]), ...(publicChoices['属性']||[])];
        fieldChoices.value={...C.defaults,...suggestions.choices,'属性':[...new Set([...(C.defaults['属性']||[]),...(suggestions.choices['属性']||[])])]};
        partChoices.value=[...new Set([...defaultMemberParts,...suggestions.parts])];
        limits.value = data.limits;
        eventsEnabled.value = local || data.eventsEnabled === true;
        admin.value = data.role === 'admin';
        canModerate.value = data.canModerate === true;
        if(!canModerate.value && editorTab.value==='moderation')editorTab.value='band';
        canManage.value = data.canManage === true;
        loginId.value = data.userId || '';
        registeredUsers.value = data.users || [];
        serverVersion = data.termsVersion || terms.version;
        consentRequired.value = data.consentRequired === true;
        drafts.value = data.records.length ? data.records.map(record => makeFormDraft(record.band, record)) : [makeFormDraft({})];
        drafts.value.forEach(draft => baselines.set(draft, draftText(draft)));
        active.value = 0;
        if ((!loaded.value || accepted.value) && !data.records.length && !data.consentRequired) editorTab.value = 'profile';
        recoveryStore = data.userId || local ? draftStore(sessionStorage, `${local?'test':'live'}:${data.userId || 'preview'}:${admin.value?'admin':'user'}:bands`) : undefined;
        const recovery = recoveryStore?.read<Recovery>();
        if (!data.records.length && recovery?.entries.some(item => !item.id)) drafts.value = [];
        let restored = 0, skipped = 0;
        for (const item of recovery?.entries || []) {
            if (!item.content || !item.content.band || !item.content.tags || !item.content.extras || !Array.isArray(item.content.members) || !item.content.links) continue;
            if (item.id) {
                const target = drafts.value.find(draft => draft.id === item.id && draft.status !== 'deleted');
                if (!target || target.revision !== item.revision) { skipped++; continue; }
                Object.assign(target, editableDraft(restoreDraftContent(item.content as Draft))); restored++;
            } else { drafts.value.push({...makeFormDraft({}),...editableDraft(restoreDraftContent(item.content as Draft))}); restored++; }
        }
        if (!drafts.value.length) { const blank=makeFormDraft({});drafts.value=[blank];baselines.set(drafts.value[0]!,draftText(blank)); }
        if (restored && recovery) {
            active.value = Math.min(Math.max(0,recovery.active || 0),drafts.value.length-1);
            editorTab.value = recovery.tab === 'events' ? 'events' : 'band';
        }
        if(canModerate.value && (local || linkedReviewId) && reviewQuery.get('tab')==='moderation'){
            editorTab.value='moderation';
            if(linkedReviewId){
                const index=drafts.value.findIndex(draft=>draft.id===linkedReviewId);
                if(index>=0)selectDraft(index);
                else moderationOnlyId.value=linkedReviewId;
            }
        } else if(linkedReviewId && !canModerate.value) {
            message(t('moderationDiff.forbidden'),true);
        }
        ownerInput.value = '';
        loaded.value = true;
        restoring = false;
        refreshDirty();
        persistDrafts();
        document.title = `${t('brand.name')}｜${t('navigation.register')}`;
        message(restored ? '未保存の入力を復元しました。内容を確認して保存してください。' : skipped ? '一時保存後に登録情報が更新・削除されたため、その入力は復元しませんでした。' : consentRequired.value ? '初回登録の前に、同意事項をご確認ください。' : '');
        return true;
    }
    catch (e) {
        restoring = false;
        message((e as Error).message, true);
        return false;
    }
}
async function switchMode(mode: string) {
    if (busy.value || (mode === 'admin' ? admin.value || roleBlockedUntil.value > 0 : !canManage.value || !admin.value))
        return;
    if ((dirty.value || recruitmentDirty.value || musicianProfileDirty.value) && !confirm('未保存の入力があります。破棄してモードを切り替えますか？'))
        return;
    const previousRecovery = recoveryStore;
    const previous = requestedMode.value;
    busy.value = true;
    requestedMode.value = mode;
    closeDraftMenu();
    try {
        if (await load()) {
            if (mode === 'admin' && !admin.value) {
                requestedMode.value = previous;
                message(t('registration.managementRoleMissing'), true);
                return;
            }
            previousRecovery?.clear();
            sessionStorage.setItem('vbd-portal-mode', mode);
        } else {
            requestedMode.value = previous;
        }
    }
    finally {
        busy.value = false;
    }
}
async function consent() {
    if (!accepted.value || busy.value)
        return;
    busy.value = true;
    try {
        if (serverVersion !== terms.version)
            throw Error('同意事項が更新されています。再読み込みしてください。');
        await api('/api/consent', {
            accepted: true, version: terms.version
        });
        await load();
    }
    catch (e) {
        message((e as Error).message, true);
    }
    finally {
        busy.value = false;
    }
}
function imageWarningText(value: string) {
    const kind = imageLinkWarning(value);
    return kind ? t(`registration.imageLinkWarnings.${kind}`) : '';
}
async function save() {
    if (busy.value || !current.value || recruitmentEditor.value?.busy)
        return;
    const draft = current.value;
    const saveBand = !draft.id || baselines.get(draft) !== draftText(draft);
    const editor = recruitmentEditor.value;
    const saveRecruitment = editor?.dirty === true;
    if (saveBand && !bandForm.value?.reportValidity()) return;
    if (saveRecruitment && !editor.validate(() => {
        if (recruitmentDisclosure.value) recruitmentDisclosure.value.open = true;
    })) return;
    if (!saveBand && !saveRecruitment) {
        message(t('recruitment.noChanges'));
        return;
    }
    busy.value = true;
    message('保存しています…');
    let bandSaved = false;
    try {
        if (saveBand) {
            const band = output(draft);
            if(admin.value&&!draft.id&&hasDuplicateSavedBand(band['活動名']||'',drafts.value))throw Error(t('registration.errors.DUPLICATE_BAND_NAME'));
            const hash = JSON.stringify(band);
            if (hash !== draft.hash) {
                draft.hash = hash;
                draft.submissionId = crypto.randomUUID();
            }
            const saved = await api('/api/save', {
                mode: admin.value ? 'admin' : 'user', registrationId: draft.id, revision: draft.revision, submissionId: draft.submissionId, band
            });
            if (Array.isArray(band[C.Links.field])) {
                draft.band[C.Links.field] = JSON.stringify(band[C.Links.field]);
                for (const key of C.Links.legacy) delete draft.band[key];
                draft.links = makeFormDraft(draft.band).links;
            }
            draft.id = saved.id;
            draft.revision = saved.revision;
            draft.status = saved.status;
            draft.registrationSource = saved.registrationSource;
            baselines.set(draft, draftText(draft));
            refreshDirty();
            persistDrafts();
            bandSaved = true;
        }
        if (saveRecruitment) await editor.saveChanges();
        message(local ? 'このブラウザ内に保存しました。公開データへの送信は行っていません。'
            : saveBand ? '保存しました。バンド情報は承認後に公開されます。' : t('recruitment.saved'));
    }
    catch (e) {
        const detail = (e as Error).message;
        message(bandSaved ? t('recruitment.partialSave', {detail}) : detail, true);
    }
    finally {
        busy.value = false;
    }
}
const { cropUpload, cancelCrop, upload, uploadCropped } = useImageUpload({
    current, admin, busy, limits, api, message, closeDraftMenu
});
const imageCrops = computed(() => readCrops(current.value?.band[cropField]));
const displayCrop = ref<{key:string;url:string;draft:Draft}>();
for (const key of imageKeys) {
    watch(() => [current.value, current.value?.band[key]] as const, ([draft, url], [previous, oldUrl]) => {
        if (draft && draft === previous && url !== oldUrl) updateCrop(key);
    }, {flush:'sync'});
}
function openDisplayCrop(key:string) {
    const draft = current.value;
    const image = bandImage(draft?.band[key], {localPreview:local});
    if (image && draft) displayCrop.value = {key,url:image.url,draft};
}
function updateCrop(key:string, crop?:ImageCrop) {
    if (!current.value) return;
    const crops = {...imageCrops.value};
    if (crop?.some(Boolean)) crops[key] = crop;
    else delete crops[key];
    current.value.band[cropField] = Object.keys(crops).length ? JSON.stringify(crops) : '';
}
function applyDisplayCrop(crop:ImageCrop) {
    if (displayCrop.value?.draft === current.value && displayCrop.value) updateCrop(displayCrop.value.key,crop);
    displayCrop.value = undefined;
}
const media = computed(() => ({
    photo: withCrop(bandImage(current.value?.band['アー写'], { localPreview: local }), imageCrops.value['アー写']), logo: withCrop(bandImage(current.value?.band['ロゴ'], { localPreview: local }), imageCrops.value['ロゴ']), icon: withCrop(bandImage(current.value?.band['アイコン'], { localPreview: local }), imageCrops.value['アイコン']), position: logoPosition(current.value?.band['ロゴ配置位置'])
}));
function resetLogoTransform() {
    if (!current.value) return;
    const [x, y] = LogoPosition.read(media.value.position);
    const [, , width, angle] = LogoPosition.read(y < 0 ? 'separate' : 'top-left');
    current.value.band['ロゴ配置位置'] = LogoPosition.writeFree([x, y, width, angle]);
}
const previewAvatar = computed(() => {
    const draft = current.value;
    const accounts = (draft?.links || []).filter(row => row.type === 'x').map(row => row.url.trim());
    return bandAvatar({
        ...media.value,
        links: accounts.map(account => ({url: account.startsWith('@') ? 'https://x.com/' + account.slice(1) : account})),
        members: (draft?.members || []).map(member => ({ twitterId: member.account }))
    });
});
const videoId = computed(() => C.videoId(current.value?.band['YouTube動画URL'] || ''));
function addBand() {
    if (busy.value)
        return;
    const blank = drafts.value.findIndex(draft => !draft.id && draftText(draft) === draftText(makeFormDraft({})));
    if (blank >= 0) {
        active.value = blank;
        message('未入力の新規バンドを表示しました。');
        return;
    }
    if (!admin.value && drafts.value.length >= 10)
        return;
    drafts.value.push(makeFormDraft({}));
    active.value = drafts.value.length - 1;
}
function removeFromList(draft: Draft) {
    const index = drafts.value.indexOf(draft);
    if (index < 0)
        return;
    const selected = current.value;
    drafts.value.splice(index, 1);
    if (!drafts.value.length) {
        drafts.value.push(makeFormDraft({}));
        baselines.set(drafts.value[0]!, draftText(drafts.value[0]!));
    }
    const retained = selected && drafts.value.indexOf(selected);
    active.value = retained !== undefined && retained >= 0 ? retained : Math.min(index, drafts.value.length - 1);
    refreshDirty();
}
function removeUnsaved(draft: Draft) {
    draftMenu.value = null;
    if (busy.value || draft.id)
        return;
    if (draftText(draft) !== draftText(makeFormDraft({})) && !confirm(`未登録の「${draft.band['活動名'] || '新規バンド'}」を削除しますか？入力内容は失われます。`))
        return;
    removeFromList(draft);
    message('未登録のバンドを一覧から削除しました。');
}
function openDraftMenu(event: MouseEvent | KeyboardEvent, draft: Draft) {
    if (draft.id || busy.value)
        return;
    event.preventDefault();
    const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
    draftMenu.value = {
        draft, x: Math.max(8, Math.min(('clientX' in event && event.clientX) || rect.left, innerWidth - 230)), y: Math.max(8, Math.min(('clientY' in event && event.clientY) || rect.bottom, innerHeight - 65))
    };
    void nextTick(() => menuElement.value?.querySelector('button')?.focus());
}
function closeDraftMenu() {
    draftMenu.value = null;
}
function menuKey(event: KeyboardEvent) {
    if (event.key === 'Escape')
        closeDraftMenu();
}
async function importBands(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file || !admin.value || busy.value)
        return;
    busy.value = true;
    try {
        if (file.size > 65536)
            throw Error('64KiB以内のJSONを選んでください。');
        const added = C.parseImport(await file.text()).map(band => makeFormDraft(band));
        const start = drafts.value.length;
        drafts.value.push(...added);
        active.value = start;
        message(`${added.length}件を新規バンドとして読み込みました。内容を確認し、各バンドで「登録・変更を保存」を押してください。`);
    }
    catch (e) {
        message('読み込み失敗：' + (e as Error).message, true);
    }
    finally {
        busy.value = false;
        input.value = '';
    }
}
async function deleteBand() {
    const draft = current.value;
    if (!admin.value || busy.value || !draft)
        return;
    const text = draft.id ? '掲載を削除します。履歴は保持され、Discordの /band-restore から復元できます。' : '未保存の入力を削除します。';
    if (!confirm(`「${draft.band['活動名'] || '新規バンド'}」を削除しますか？\n${text}`))
        return;
    busy.value = true;
    try {
        if (draft.id)
            await api('/api/delete', {
                mode: 'admin', registrationId: draft.id, revision: draft.revision, requestId: crypto.randomUUID()
            });
        removeFromList(draft);
        message(draft.id ? (local ? 'テスト用の登録を削除しました。' : '掲載削除を保存しました。サイトへの反映は更新処理後です。') : '未保存の入力を削除しました。');
    }
    catch (e) {
        message((e as Error).message, true);
    }
    finally {
        busy.value = false;
    }
}
async function logout() {
    if (busy.value || loggingOut.value)
        return;
    if ((dirty.value || recruitmentDirty.value || musicianProfileDirty.value) && !confirm('未保存の入力があります。ログアウトしますか？'))
        return;
    loggingOut.value = true;
    busy.value = true;
    closeDraftMenu();
    try {
        await api('/api/logout', {});
        clearSessionDrafts(sessionStorage);
        sessionStorage.removeItem('vbd-portal-mode');
        recoveryStore = undefined;
        dirty.value = false;
        location.href = '/auth/logged-out';
    }
    catch (e) {
        loggingOut.value = false;
        busy.value = false;
        message((e as Error).message, true);
    }
}
function unload(event: BeforeUnloadEvent) {
    persistDrafts();
    if (dirty.value || recruitmentDirty.value || musicianProfileDirty.value) {
        event.preventDefault();
        event.returnValue = '';
    }
}
watch(drafts, () => {
    if (loaded.value) {
        refreshDirty();
        persistDrafts();
    }
}, {
    deep: true, flush: 'sync'
});
watch(editorTab, persistDrafts);
watch(active, () => {
    persistDrafts();
    ownerInput.value = '';
});
onMounted(() => {
    if (!loginEntry.value) void load();
    window.addEventListener('beforeunload', unload);
    window.addEventListener('pointerdown', closeDraftMenu);
    window.addEventListener('keydown', menuKey);
    window.addEventListener('resize', closeDraftMenu);
});
onUnmounted(() => {
    window.removeEventListener('beforeunload', unload);
    window.removeEventListener('pointerdown', closeDraftMenu);
    window.removeEventListener('keydown', menuKey);
    window.removeEventListener('resize', closeDraftMenu);
});
</script>

<template>
  <RegistrationIntro v-if="loginEntry" :local-preview="local" @preview="openPreviewEditor"/>
  <div v-else class="registration band-db" :class="{'independent-panes':admin||editorTab==='moderation'}" :aria-busy="loggingOut">
    <div v-if="loggingOut" class="logout-overlay" role="status" aria-live="polite"><p>ログアウトしています…</p></div>
    <ImageCropDialog v-if="displayCrop" :display-url="displayCrop.url" :label="displayCrop.key" :initial-crop="imageCrops[displayCrop.key]"
      @cancel="displayCrop=undefined" @apply-crop="applyDisplayCrop"/>
    <ImageCropDialog v-if="cropUpload" :file="cropUpload.file" :label="cropUpload.key" :limit="cropUpload.limit" @cancel="cancelCrop" @confirm="uploadCropped"/>
    <div class="registration-body" :inert="loggingOut">
    <header><div class="registration-brand-row"><a class="registration-brand-link" :href="local?uiLinks.bandHome:'https://serieindustry.com'+uiLinks.bandHome" :aria-label="t('registration.backToDb')"><BandWordmark/></a><span aria-hidden="true">｜</span><h1>{{ t('navigation.register') }}</h1></div><span class="mode">{{ admin?'管理用':canManage?'個人用':'通常用' }}</span>
      <div v-if="canManage" class="mode-switch" role="group" aria-label="利用モード"><button type="button" :aria-pressed="admin" :disabled="busy||roleBlockedUntil>0" @click="switchMode('admin')">{{ t('registration.adminMode') }}</button><button type="button" :aria-pressed="!admin" :disabled="busy" @click="switchMode('user')">{{ t('registration.personalMode') }}</button></div>
      <div v-else-if="loaded" class="mode-switch"><button type="button" :disabled="busy||roleBlockedUntil>0" @click="switchMode('admin')">{{ t('registration.checkManagementRole') }}</button></div>
      <p>{{ admin?'登録済みバンドの編集と運営登録ができます。':t('registration.personalDescription') }}変更は承認後に公開されます。</p>
      <p class="privacy-link">ログイン状態の維持と安全な操作のためにCookieを使用します。<br><a :href="local?'/#/privacy':'https://serieindustry.com/#/privacy'" target="_blank" rel="noopener noreferrer">プライバシー・外部送信について（別タブ）</a></p>
      <div class="header-account-area"><p class="discord-announcement" id="discord-updates">{{ t('registration.discordUpdates') }}</p><div class="header-account-actions"><a class="account-action discord-action" :href="uiLinks.discord" target="_blank" rel="noopener noreferrer" aria-describedby="discord-updates" :aria-label="t('common.openNewTab',{label:t('navigation.discord')})">{{ t('navigation.discord') }} <UiIcon/></a><button class="account-action logout-action" type="button" :disabled="busy" @click="logout">{{ loggingOut?'ログアウト中…':t('common.logout') }}</button></div></div>
      <div v-if="roleBlockedUntil>0" class="role-limit" role="status"><p>{{ roleLimitMessage }}</p><button v-if="requestedMode!=='user'" type="button" :disabled="busy" @click="openPersonalMode">{{ t('registration.openPersonal') }}</button></div>
      <p v-if="!loaded||consentRequired" role="status" aria-live="polite" :class="{error}">{{ notice }}</p>
    </header>
    <p v-if="!loaded" class="loading">{{ roleBlockedUntil>0?'管理権限の確認を停止しています。「個人用で開く」から続けられます。':error?'読み込みに失敗しました。上のメッセージを確認してください。':'読み込み中です。' }}</p>
    <section v-else-if="consentRequired" class="consent card" aria-labelledby="consent-title">
      <h2 id="consent-title">{{ terms.title }}</h2><p>{{ terms.introduction }}</p><ol><li v-for="clause in terms.clauses" :key="clause">{{ clause }}</li></ol>
      <label><input v-model="accepted" type="checkbox" :disabled="busy"> 上記の内容を確認し、誓約・同意します。</label>
      <button class="primary" :disabled="!accepted||busy" @click="consent">同意して登録画面へ進む</button>
    </section>
    <div v-else-if="current" class="registration-workspace">
      <nav class="editor-tabs moderation-tabs" :aria-label="t('navigation.register')">
        <button type="button" :aria-pressed="['band','events'].includes(editorTab)" @click="moderationOnlyId='';editorTab='band'">{{ t('recruitment.bandManagement') }}</button>
        <button type="button" :aria-pressed="editorTab==='profile'" @click="editorTab='profile'">{{ t('recruitment.profile') }}</button>
        <button v-if="canModerate" type="button" :aria-pressed="editorTab==='moderation'" @click="editorTab='moderation'">モデレーション</button>
      </nav>
      <main class="registration-editor">
      <aside class="card"><h2>{{ admin?t('registration.registeredBands'):t('registration.myBands') }}（{{ drafts.length }}）</h2>
        <ol><li v-for="(draft,index) in drafts" :key="draft.id||index" class="draft-row" @contextmenu="openDraftMenu($event,draft)">
          <button class="draft-select" :aria-current="active===index&&!moderationOnlyId" :disabled="busy" @click="selectDraft(index)" @keydown.shift.f10.prevent="openDraftMenu($event,draft)">{{ draft.band['活動名']||'新規バンド' }}<span v-if="admin" class="source-badge" :class="{managed:draft.registrationSource==='admin'||!draft.id}">{{ sourceLabel(draft) }}</span><span v-if="!draft.id" class="draft-status">{{ t('common.unregistered') }}</span></button>
          <button v-if="!draft.id" class="draft-remove" type="button" :disabled="busy" :aria-label="`未登録の${draft.band['活動名']||'新規バンド'}を削除`" title="未登録のバンドを削除" @click="removeUnsaved(draft)"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="m6 6 12 12M6 18 18 6"/></svg></button>
        </li></ol>
        <button :disabled="busy||(!admin&&drafts.length>=10)" @click="addBand">＋ バンド追加</button><FileUploadButton v-if="admin" class="import-label" label="JSONを読み込む" accept=".json,application/json" :disabled="busy" @change="importBands"/><p v-if="admin" class="hint">1〜20件・64KiB以内。読み込み後、各バンドを保存してください。</p>
        <template v-if="editorTab==='moderation' && extraModerationRecords.length">
          <h3>{{ local ? '審査テスト・その他のバンド' : 'その他の審査対象' }}</h3>
          <ol><li v-for="record in extraModerationRecords" :key="record.id">
            <button type="button" :aria-current="moderationOnlyId===record.id" @click="moderationOnlyId=record.id">{{ record.name }}</button>
          </li></ol>
        </template>
      </aside>
      <div ref="editorScroll" class="editor-column">
        <RecruitmentRegistration v-if="editorTab==='profile'" band-id=""
          :main-genres="fieldChoices['メインジャンル']" :subgenres="profileSubgenres" :part-choices="partChoices"
          :attribute-suggestions="profileAttributeSuggestions"
          :request="api" :recovery-key="`${local?'test':'live'}:${loginId}:recruitment:profile`"
          @dirty="musicianProfileDirty = $event" @saved="recruitmentEditor?.refreshSuggestions()"/>
        <BandModeration v-if="editorTab==='moderation'&&canModerate" :request="api"
          :registration-id="moderationOnlyId || current.id" :linked-id="linkedReviewId" :linked-revision="linkedReviewRevision" @records="moderationRecords=$event"/>
        <div :hidden="!['band','events'].includes(editorTab)" class="band-edit-content"><div v-if="eventsEnabled" class="editor-tabs" role="group" aria-label="登録する情報"><button type="button" :aria-pressed="editorTab==='band'" @click="editorTab='band'">バンド情報</button><button type="button" :aria-pressed="editorTab==='events'" @click="editorTab='events'">ライブ予定登録</button><a :href="local?'/#/VRCBandDB/events':'https://serieindustry.com/#/VRCBandDB/events'" target="_blank" rel="noopener noreferrer">{{ t('navigation.events') }} <UiIcon/></a></div><form id="band-registration-form" ref="bandForm" v-show="editorTab==='band'" novalidate @submit.prevent="save">
        <div class="editor-title-row"><h2>{{ current.band['活動名']||'新規バンド' }}{{ current.id?' の編集':' の登録' }}</h2><p class="required-note"><span class="required" aria-hidden="true">*</span> は必須項目です。</p></div>
        <p v-if="admin"><span class="source-badge" :class="{managed:current.registrationSource==='admin'||!current.id}">{{ sourceLabel(current) }}</span></p>
        <section v-if="admin&&current.id" class="card ownership" aria-labelledby="ownership-title">
          <h3 id="ownership-title">所有者・移譲</h3>
          <p>現在の所有者：<span v-if="!current.ownerUserIds?.length">{{ current.ownershipType==='admin'||current.registrationSource==='admin'?'運営':'未設定（本人との紐付けなし）' }}</span><template v-else><a v-for="id in current.ownerUserIds" :key="id" :href="`https://discord.com/users/${id}`" target="_blank" rel="noopener noreferrer">{{ ownerLabel(id) }}</a></template></p>
          <label for="owner-search">登録済みユーザーを検索</label><input id="owner-search" v-model="ownerSearch" type="search" :disabled="busy" placeholder="表示名・ユーザー名・IDで検索"><label for="owner-select">移譲先ユーザー</label><select id="owner-select" v-model="ownerInput" :disabled="busy"><option value="">移譲先を選択してください</option><option value="admin">運営</option><option v-if="ownerInput&&ownerInput!=='admin'&&!matchingUsers.some(user=>user.id===ownerInput)" :value="ownerInput">{{ ownerLabel(ownerInput) }}</option><option v-for="user in matchingUsers" :key="user.id" :value="user.id">{{ ownerLabel(user.id) }}</option></select><p v-if="!matchingUsers.length" class="hint">該当するユーザーがいません。</p><label for="owner-id">DiscordユーザーIDで直接指定</label><div class="ownership-input"><input id="owner-id" v-model="ownerInput" type="text" inputmode="numeric" maxlength="25" :disabled="busy" placeholder="DiscordユーザーIDを入力"><button v-if="loginId" type="button" :disabled="busy" @click="ownerInput=loginId">自分のIDを入力</button><button type="button" :disabled="busy||!validOwner" @click="transferOwnership">所有者を移譲</button></div>
          <p class="hint">選択肢には、この機能追加後にDiscordログインしたユーザーが表示されます。同名の場合はユーザー名・IDで確認してください。移譲先は未ログイン・サーバー未参加でも指定できます。現在の所有者は置き換わります。</p>
          <p class="hint">運営が所有するものに運営登録マークを表示します。ユーザーへの移譲でマークが外れ、運営への移譲でマークが付きます。公開ページはデータ更新後に反映されます。</p>
          <details v-if="current.ownershipAudit?.length"><summary>移譲履歴（最新5件）</summary><ul><li v-for="(entry,index) in [...current.ownershipAudit].reverse()" :key="index">{{ new Date(entry.at).toLocaleString("ja-JP",{timeZone:"Asia/Tokyo"}) }}：{{ ownerLabel(entry.by) }} <UiIcon name="right"/> {{ ownerLabel(entry.owner) }}</li></ul></details>
        </section>
        <fieldset :disabled="busy" class="form-body">
          <section v-for="{id:section,title,fields:keys} in sections" :key="section" class="card"><h3>{{ title }}</h3><p v-if="section==='images'" class="hint">{{ t('registration.imageHelp') }}</p><div class="grid">
            <div v-for="key in keys" :key="key" class="field" :class="{wide:key==='バンドメンバー'||key==='コメント'||key===C.Links.field}">
              <label :for="`field-${key}`">{{ labels[key]||key }} <span v-if="requiredFields.includes(key) || (key===C.Links.field && !admin)" class="required" aria-hidden="true">*</span><span v-if="fieldWarning(key)" :id="`warning-${key}`" class="input-warning" role="status">{{ fieldWarning(key) }}</span></label>
              <template v-if="key==='バンドメンバー'">
                <fieldset v-for="(member,index) in current.members" :key="index" class="member"><legend>メンバー {{ index+1 }}</legend>
                  <SuggestionInput v-model="member.part" :options="partChoices" label="パート"/><label>名前 <span class="required">*</span><input v-model="member.name" required maxlength="1000"></label><label>XのID・プロフィールURL<input v-model="member.account" maxlength="1000"></label><button type="button" @click="current.members.splice(index,1)">{{ t('common.remove') }}</button>
                </fieldset><button type="button" @click="current.members.push({part:'',name:'',account:''})">＋ メンバー追加</button>
              </template>
              <template v-else-if="C.multiple.includes(key)||key==='サブジャンル'">
                <div v-if="fieldChoices[key]" class="checks" role="group" :aria-label="labels[key]||key" :aria-required="requiredFields.includes(key)"><label v-for="choice in fieldChoices[key]" :key="choice"><input v-model="current.tags[key]" type="checkbox" :value="choice">{{ choice }}</label></div>
                <div v-for="(_item,index) in current.extras[key]" :key="index" class="item-row"><SuggestionInput v-if="key==='募集パート'" v-model="current.extras[key]![index]!" :options="partChoices" :label="`${key} ${index+1}`"/><label v-else>{{ key }} {{ index+1 }}<input v-model="current.extras[key]![index]" maxlength="1000"></label><button type="button" @click="current.extras[key]!.splice(index,1)">{{ t('common.remove') }}</button></div>
                <button v-if="key==='サブジャンル'||C.otherAllowed.includes(key)" type="button" @click="current.extras[key]!.push('')">{{ key==='募集パート'?'＋ 募集パート（自由入力）':`＋ ${key}を追加` }}</button>
                <p v-if="C.multiple.includes(key)" class="hint">複数選択できます。</p>
                <details v-if="key==='募集パート'&&canEditRecruitment" :key="current.id"
                  :ref="element => recruitmentDisclosure = element as HTMLDetailsElement || undefined" class="recruitment-disclosure"
                  @toggle="($event.currentTarget as HTMLDetailsElement).open && (recruitmentLoaded ? recruitmentEditor?.refreshSuggestions() : (recruitmentLoaded=true))">
                  <summary>{{ t('recruitment.listingTab') }}</summary>
                  <RecruitmentRegistration v-if="recruitmentLoaded"
                    :ref="instance => recruitmentEditor = instance as InstanceType<typeof RecruitmentRegistration> || undefined"
                    embedded :band-id="current.id!" :request="api"
                    :recovery-key="recruitmentRecoveryKey(current.id!)" @dirty="recruitmentDirty=$event"/>
                </details>
              </template>
              <select v-else-if="fieldChoices[key]" :id="`field-${key}`" v-model="current.band[key]" :required="requiredFields.includes(key)"><option value="">未設定</option><option v-for="choice in fieldChoices[key]" :key="choice">{{ choice }}</option><option v-if="current.band[key]&&!fieldChoices[key]!.includes(current.band[key]!)" :value="current.band[key]">{{ current.band[key] }}（既存値）</option></select>
              <div v-else-if="key===C.Links.field" class="link-editor">
                <div v-for="(row,index) in current.links" :key="index" class="link-entry">
                  <select v-model="row.type" :disabled="index===0" :aria-label="t('linkEditor.service')"><option v-for="item in C.Links.templates" :key="item.type" :value="item.type">{{ item.label }}</option></select>
                  <input v-model="row.url" :aria-describedby="C.Links.domainMismatch(row.type,row.url) ? 'link-warning-'+index : undefined" :aria-label="t('labels.links')" :placeholder="row.type==='email'?'mail@example.com':'https://…'">
                  <input v-if="row.type==='other'||row.label" v-model="row.label" :aria-label="t('linkEditor.title')" :placeholder="t('linkEditor.title')">
                  <button v-if="index>0" class="link-remove" type="button" :aria-label="t('common.remove')" :title="t('common.remove')" @click="current.links.splice(index,1)"><UiIcon name="trash"/></button>
                  <p v-if="C.Links.domainMismatch(row.type,row.url)" :id="'link-warning-'+index" class="input-warning link-warning" role="status">{{ t('linkEditor.domainMismatch') }}</p>
                </div>
                <p v-if="!admin" class="hint">{{ t('linkEditor.requiredX') }}</p>
                <div class="link-add">
                  <label>{{ t('linkEditor.template') }}
                    <select v-model="linkTemplate">
                      <option v-for="item in linkTemplateChoices" :key="item.type" :value="item.type">{{ item.label }}</option>
                    </select>
                  </label>
                  <button type="button" :disabled="current.links.length>=C.Links.limit" @click="current.links.push({type:linkTemplate,label:'',url:''})">{{ t('linkEditor.add') }}</button>
                </div>
              </div>
              <textarea v-else-if="key==='コメント'" :id="`field-${key}`" v-model="current.band[key]" :required="requiredFields.includes(key)" maxlength="4000"/>
              <input v-else :id="`field-${key}`" v-model="current.band[key]" :required="requiredFields.includes(key)" maxlength="4000" :aria-describedby="fieldWarning(key)?`warning-${key}`:undefined">
              <template v-if="imageKeys.includes(key)"><p v-if="imageLinkWarning(current.band[key]||'')" class="input-warning" role="status">{{ imageWarningText(current.band[key]||'') }}</p><FileUploadButton class="upload" label="PNG画像を選択" accept="image/png" :disabled="busy" @change="upload(key,$event)"/><p v-if="limits[key]" class="hint">{{ limits[key]!.width }}×{{ limits[key]!.height }}px以内・{{ limits[key]!.bytes/1048576 }}MiB以内</p><p v-if="current.band[key]&&!bandImage(current.band[key],{localPreview:local})" class="error">画像を読み込めません。</p></template>
              <div v-if="imageKeys.includes(key) && bandImage(current.band[key],{localPreview:local})" class="image-crop-controls">
                <button type="button" @click="openDisplayCrop(key)">{{ t('imageCrop.title') }}</button>
                <button v-if="imageCrops[key]" type="button" @click="updateCrop(key)">{{ t('imageCrop.reset') }}</button>
              </div>
              <BandImage v-if="key==='アイコン'" opaque-backdrop purpose="icon" class="input-icon-preview" :image="previewAvatar" alt="アイコンのプレビュー"/>
              <template v-if="key==='YouTube動画URL'"><BandVideo v-if="videoId" :video-id="videoId"/><p v-else-if="current.band[key]" class="error">動画を読み込めません。YouTubeの動画URLを確認してください。</p></template>
            </div>
          </div>
          <button v-if="section==='introduction'&&admin" class="delete-band" type="button" @click="deleteBand">{{ t('common.remove') }}</button>
          <section v-if="section==='images'" class="layout-preview" aria-label="画像とロゴ配置のプレビュー">
            <h4>表示プレビュー</h4>
            <p v-if="media.photo && media.logo" class="hint">{{ t('logoPlacement.help') }}</p>
            <button v-if="media.photo && media.logo" type="button" @click="resetLogoTransform">{{ t('logoPlacement.resetTransform') }}</button>
            <div class="preview-body"><div class="preview-heading"><BandImage opaque-backdrop purpose="icon" class="icon-preview" :image="previewAvatar" alt="アイコン"/><strong>{{ current.band['活動名']||'バンド名' }}</strong></div><BandVisual preview natural-photo editable :photo="media.photo" :logo="media.logo" :position="media.position"
              :move-label="t('logoPlacement.move')" :resize-label="t('logoPlacement.resize')" :rotate-label="t('logoPlacement.rotate')"
              @position="current.band['ロゴ配置位置']=$event"/></div>
            <p v-if="!media.photo&&!media.logo" class="hint">画像を選択するかURLを入力すると、配置を確認できます。</p>
          </section>
          </section>
        </fieldset>
      </form><LiveEventEditor :recovery-key="loginId ? `${local?'test':'live'}:${loginId}:${admin?'admin':'user'}:events:${current.id||active}` : undefined" :active="editorTab==='events'" @notice="message($event.text,$event.error)" v-if="eventsEnabled" :request="api" v-show="editorTab==='events'" :band-id="current.id" :band-name="current.band['活動名']||'新規バンド'" :admin="admin" :local-preview="local"/><div class="save-bar"><p v-if="notice" class="save-notice db-multiline" role="status" aria-live="polite" :class="{error}">{{ notice }}</p><button v-if="editorTab==='band'" form="band-registration-form" class="primary save" :disabled="busy" type="submit">{{ busy?'処理中…':'登録・変更を保存' }}</button></div></div></div>
      </main>
    </div>
    <div v-if="draftMenu" ref="menuElement" class="draft-menu" role="menu" :style="{left:`${draftMenu.x}px`,top:`${draftMenu.y}px`}" @pointerdown.stop><button role="menuitem" type="button" @click="removeUnsaved(draftMenu.draft)">未登録のバンドを削除</button></div>
  </div>
  </div>
</template>

<style scoped>
.recruitment-disclosure{margin-top:12px;padding:12px;border:1px solid var(--db-border-input);border-radius:var(--db-radius-control);background:var(--db-surface-muted)}
.recruitment-disclosure summary{font-size:13px;font-weight:700;cursor:pointer}
.recruitment-disclosure summary:focus-visible{outline:3px solid var(--db-focus-ring);outline-offset:3px}
.item-row :deep(.suggestion-input){flex:1}

.registration-brand-row{display:flex;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:12px}.registration-brand-row h1{margin:0}.registration-brand-link{display:block;flex-shrink:0;margin-right:-32px}@media(max-width:760px){.registration-brand-link{margin-right:-20px}}@media(max-width:400px){.registration-brand-link{margin-right:-16px}}.registration-brand-link:focus-visible{outline:3px solid var(--db-focus-ring);outline-offset:5px;border-radius:var(--db-radius-small)}
.editor-title-row{display:flex;align-items:baseline;flex-wrap:wrap;gap:8px 20px;margin:16px 0}.editor-title-row h2{margin:0}.editor-title-row .required-note{margin:0;font-size:12px;white-space:nowrap}.header-account-area{margin-top:20px;padding-top:16px;border-top:1px solid var(--db-border-divider)}.header-account-actions{display:flex;align-items:center;justify-content:space-between;gap:16px}.header-account-area .discord-announcement{margin:0 0 12px;color:var(--db-text-secondary);font-size:13px;line-height:1.7}.registration header .account-action{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:44px;min-width:112px;padding:9px 14px;border:1px solid var(--db-border-input);border-radius:var(--db-radius-control);background:var(--db-surface-white);color:var(--db-text);text-decoration:none;font-size:14px;line-height:24px;white-space:nowrap}.registration header .discord-action{background:var(--db-discord-background);border-color:var(--db-discord-border);color:var(--db-discord-text)}.registration header .discord-action:hover{background:var(--db-discord-hover)}.registration header .logout-action{background:var(--db-logout-background);border-color:var(--db-logout-border);color:var(--db-logout-text)}.registration header .logout-action:hover:not(:disabled){background:var(--db-logout-hover)}.account-action:focus-visible{outline:3px solid var(--db-focus-ring);outline-offset:3px}.logout-action{flex-shrink:0;margin-left:auto}.privacy-link a{color:var(--db-link);text-decoration:underline;text-underline-offset:3px}

.role-limit{margin:16px 0;padding:12px 16px;border:1px solid var(--db-border-control);border-radius:var(--db-radius-control);background:var(--db-surface-muted)}.role-limit p{margin:0 0 8px}
.logout-overlay{position:fixed;inset:0;z-index:10000;display:grid;place-items:center;background:#0006;cursor:wait}.logout-overlay p{padding:20px 28px;border-radius:var(--db-radius-surface);background:var(--db-surface-white);color:var(--db-text);box-shadow:0 4px 24px #0003}

.editor-column{min-width:0}.editor-tabs{display:flex;align-items:center;flex-wrap:wrap;gap:8px;margin:0 0 20px}.editor-tabs button[aria-pressed=true]{background:var(--db-primary);color:var(--db-surface-white)}.editor-tabs a{font-size:12px;margin-left:auto;color:var(--db-link)}

.source-badge{display:inline-block;border:1px solid var(--db-border-divider);border-radius:var(--db-radius-pill);padding:1px 9px;font-size:11px;line-height:1.7;margin:3px 6px;vertical-align:middle}.source-badge.managed{background:var(--db-text);color:var(--db-surface-white);border-color:var(--db-text)}

.registration{font-family:Arial,'Yu Gothic',sans-serif;background:var(--db-background);color:var(--db-text);line-height:1.7;min-height:100vh}.registration *{box-sizing:border-box}header{padding:24px max(24px,calc((100vw - 1200px)/2));background:var(--db-surface-white);border-bottom:1px solid var(--db-border-divider)}h1{font-size:24px;margin:0 0 8px}h2{font-size:19px}h3{margin:0 0 22px;padding-bottom:10px;border-bottom:1px solid var(--db-border-divider)}p{font-size:13px}.mode-switch{display:inline-flex;gap:6px;margin:10px 0 0 12px}.mode-switch button{padding:6px 14px;font-size:12px}.mode-switch [aria-pressed=true]{background:var(--db-primary);border-color:var(--db-primary);color:var(--db-surface-white)}.mode{font-size:12px;border:1px solid var(--db-border-input);border-radius:var(--db-radius-tag);padding:3px 12px}button,input,select,textarea{font:inherit}button{cursor:pointer;padding:9px 14px;border:1px solid var(--db-border-input);border-radius:var(--db-radius-control);background:var(--db-surface-white);color:inherit}button:disabled{opacity:.5;cursor:default}.primary{background:var(--db-primary);color:var(--db-surface-white);border-color:var(--db-primary)}main{display:grid;grid-template-columns:230px minmax(0,1fr);gap:24px;max-width:1250px;margin:auto;padding:24px}.card{padding:24px;background:var(--db-surface-white);border:1px solid var(--db-border-divider);border-radius:var(--db-radius-dialog);margin-bottom:20px}aside{align-self:start;position:sticky;top:20px}aside ol{list-style:none;padding:0}aside li{margin:8px 0}aside button{width:100%;text-align:left;overflow-wrap:anywhere}aside [aria-current=true]{border-color:var(--db-primary)}.draft-row{display:flex;gap:5px;align-items:stretch}.draft-select{flex:1;min-width:0}.draft-status{display:block;font-size:11px;color:var(--db-text-muted);margin-top:3px}aside .draft-remove{width:32px;flex-shrink:0;padding:6px;display:grid;place-items:center;color:#bc202b}.draft-remove svg{width:16px;height:16px}.draft-menu{position:fixed;z-index:1000;border:1px solid var(--db-border-input);border-radius:7px;padding:5px;background:var(--db-surface-white);box-shadow:0 4px 18px #0002}.draft-menu button{border:0;color:#bc202b}.draft-menu button:hover{background:var(--db-surface-muted)}.ownership a{display:inline-block;margin-right:12px;overflow-wrap:anywhere;color:var(--db-link)}.ownership>label{display:block;font-size:13px;font-weight:bold;margin-bottom:6px}.ownership-input{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.ownership-input input{flex:1;min-width:180px}.ownership-input button{flex-shrink:0}.ownership details{font-size:12px;overflow-wrap:anywhere}.form-body{border:0;margin:0;padding:0;min-width:0}.grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:22px}.field{min-width:0}.field>label{display:flex;align-items:center;flex-wrap:wrap;gap:5px 8px;font-size:13px;font-weight:bold;margin-bottom:7px}.wide{grid-column:1/-1}input:not([type=checkbox]):not([type=file]),textarea,select{width:100%;padding:10px;border:1px solid var(--db-border-input);border-radius:var(--db-radius-small);background:var(--db-surface-white);color:inherit}textarea{min-height:130px;resize:vertical}.input-warning{color:#896300;background:#fff4be;border:1px solid #e7c95c;border-radius:4px;padding:2px 7px;font-size:11px;font-weight:normal}.required,.error{color:#bc202b}.hint{font-size:12px;color:var(--db-text-muted)}.checks{display:flex;gap:7px;flex-wrap:wrap;margin-bottom:12px}.checks label{border:1px solid var(--db-border-input);border-radius:var(--db-radius-control);padding:5px 8px;font-size:12px}.checks label:has(:checked){border-color:var(--db-primary)}.item-row{display:flex;align-items:end;gap:8px;margin:10px 0}.item-row label{flex:1}.member{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:15px;border:1px solid var(--db-border-input);border-radius:var(--db-radius-control)}.member input,.member>button{height:44px}.member>button{align-self:end}.member label,.named-link label{font-size:12px}.named-link{display:grid;gap:10px}.upload{margin-top:12px}.upload input{display:block;font-size:12px;font-weight:normal;margin-top:5px;max-width:100%}.layout-preview{border-top:1px solid var(--db-border-divider);margin-top:24px}.layout-control{max-width:480px;margin-bottom:16px}.layout-control label{display:block;font-size:13px;font-weight:bold;margin-bottom:6px}.preview-body{max-width:var(--db-registration-preview-width)}.layout-preview :deep(.artist-visual){margin:14px 0}.layout-preview :deep(.separate-logo){height:100px;margin:14px 0}.preview-heading{display:flex;align-items:center;gap:14px}.input-icon-preview{width:112px;height:112px;margin-top:12px;border:1px solid var(--db-border-input);border-radius:var(--db-radius-surface)}.icon-preview{width:48px;height:48px;border-radius:var(--db-radius-surface)}.consent{max-width:900px;margin:24px auto;line-height:1.9}.consent li{margin-bottom:18px}.consent button{display:block;margin-top:20px}.import-label{display:block;margin-top:16px;font-size:12px}.delete-band{display:block;margin:20px 0 0 auto;color:#bc202b;border-color:#bc202b}.save-bar{position:sticky;bottom:16px;z-index:5;display:flex;align-items:stretch;gap:12px;margin-bottom:30px}.save-notice{min-height:48px;font-size:14px;line-height:1.4;flex:1;min-width:0;margin:0;padding:12px 16px;border:1px solid var(--db-border-input);border-radius:var(--db-radius-surface);background:var(--db-surface-white);box-shadow:0 3px 16px #0002;overflow-wrap:anywhere;max-height:30vh;overflow:auto}.save{display:block;min-height:48px;font-size:14px;line-height:1.4;width:fit-content;flex-shrink:0;padding:12px 24px;margin-left:auto}.save-notice.error{border-color:#bc202b}@media(max-width:760px){.save-bar{flex-direction:column;align-items:stretch}.save-notice{flex:none}.save{align-self:flex-end}}.loading{padding:24px}input[aria-invalid=true]{border-color:#bc202b}button:focus-visible,input:focus-visible,select:focus-visible,textarea:focus-visible{outline:3px solid var(--db-focus-ring);outline-offset:2px}@media(max-width:760px){main{display:block;padding:16px}.grid{grid-template-columns:1fr}aside{position:static}.card{padding:18px}.member{grid-template-columns:1fr}.consent{margin:16px}h1{font-size:20px}}
.link-editor,.link-entry{display:grid;gap:8px}
.link-entry{grid-template-columns:minmax(0,25%) minmax(0,1fr) var(--db-header-button-height);align-items:center}
.link-entry input,.link-entry select,.link-entry .link-remove{box-sizing:border-box;height:var(--db-header-button-height);min-width:0}
.link-entry input:nth-of-type(2){grid-column:2;grid-row:2}
.link-entry .link-remove{grid-column:3;grid-row:1;width:var(--db-header-button-height);padding:0}
.link-entry:first-child input:first-of-type{grid-column:2/-1}
.link-warning{grid-column:1/-1;margin:0}.link-add{display:flex;align-items:end;flex-wrap:wrap;gap:8px}.link-add select{width:auto}
@media(max-width:580px){.link-entry{grid-template-columns:minmax(0,1fr) var(--db-header-button-height)}.link-entry select{grid-column:1/-1}.link-entry input{grid-column:1}.link-entry:first-child input:first-of-type{grid-column:1/-1}.link-entry input:nth-of-type(2){grid-column:1;grid-row:auto}.link-entry .link-remove{grid-column:2;grid-row:2}}

.image-crop-controls{display:flex;gap:8px;flex-wrap:wrap;margin-block:8px}

.band-edit-content[hidden]{display:none}
.moderation-tabs{margin:12px auto 0;padding-inline:24px;width:min(100%,1250px)}
@media(min-width:761px){
 .independent-panes .registration-editor{height:100dvh;width:100%;grid-template-rows:minmax(0,1fr);padding-bottom:12px}
 .independent-panes .registration-editor>aside,.independent-panes .editor-column{height:100%;min-height:0;overflow:auto}
 .independent-panes .registration-editor>aside{position:static;margin-bottom:0;padding:16px}
 .independent-panes .editor-column{padding-inline-end:8px}
}
</style>
