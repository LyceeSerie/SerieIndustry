// Included only in the test build. No production API or external storage is used.
if (!['127.0.0.1', 'localhost', '[::1]'].includes(location.hostname)) {
  document.documentElement.hidden = true;
  throw new Error('Local preview only');
}
window.VBD_PORTAL = true;
const previewParams = new URLSearchParams(location.search);
const requestedPreviewRole = previewParams.get('role');
const previewRole = ['admin','moderator'].includes(requestedPreviewRole) ? requestedPreviewRole : 'user';
const previewCanModerate = previewRole !== 'user';
const previewUserId=previewRole==='moderator'?'222222222222222222':'111111111111111111';
window.VBD_PREVIEW_OUTPUT = (core, target, options = {}) => {
  const input = { ...target }, images = {};
  for (const field of ['ロゴ', 'アイコン', 'アー写']) if (String(input[field] || '').startsWith('data:image/png;base64,')) {
    images[field] = input[field];
    input[field] = 'https://example.invalid/local-preview.png';
  }
  return { ...JSON.parse(core.output([input],options))[0], '画像表示切り抜き': input['画像表示切り抜き'] || '', ...images };
};
const previewStorageKey = 'vbd-registration-preview-v2';
const previewConsentKey='vbd-registration-preview-consent';
const previewTermsVersion='2026-11-21-v1';
const previewConsented=()=>localStorage.getItem(previewConsentKey)===previewTermsVersion;
const previewLimits = {
  'ロゴ': { bytes: 2097152, width: 1024, height: 512 },
  'アイコン': { bytes: 524288, width: 256, height: 256 },
  'アー写': { bytes: 16777216, width: 3840, height: 2160 },
};
let previewRecords;
try { previewRecords = JSON.parse(localStorage.getItem(previewStorageKey) || 'null'); } catch { /* Reset invalid preview data. */ }
if (!Array.isArray(previewRecords)) previewRecords = [{
  id: '00000000-0000-4000-8000-000000000001', revision: 1, status: 'approved', owner: 'self', source: 'user',
  band: { '活動名': '登録画面テストバンド', 'コメント': 'ローカル確認用データです。自由に編集できます。',
    '活動形態１': 'バンド', '活動形態２': 'オリジナル', '活動形態３': '活動中',
    '活動プラットフォーム': 'VRChat', 'メインジャンル': 'ロック', 'サブジャンル': 'オルタナティヴ、シューゲイザー', '属性': 'インスト', '募集パート':'ドラム',
    'アイコン': 'https://example.invalid/test-icon.png', 'アー写': 'https://example.invalid/test-photo.png',
    'リンク一覧': JSON.stringify([{type:'x',url:'https://x.com/zerry_furai'},{type:'tiktok',url:'https://www.tiktok.com/@example'},{type:'instagram',url:'https://www.instagram.com/example/'},{type:'booth',url:'https://example.booth.pm/'}]), '活動時間帯': '21:00〜24:00' },
}];
if(!previewRecords.some(record=>record.id==='00000000-0000-4000-8000-000000000002'))previewRecords.push({
  ...structuredClone(previewRecords[0]), id:'00000000-0000-4000-8000-000000000002',owner:'other',source:'admin',
  band:{...previewRecords[0].band,'活動名':'管理用テストバンド（他の登録者）'},
});
const moderationKey = 'vbd-moderation-preview-v1';
function moderationFixtures(){
  const asset=name=>(location.origin || 'http://127.0.0.1:5174')+'/test-assets/'+name+'.png';
  return ['pending','rejected','pending'].map((status,index)=>{
    const name = ['審査テスト・承認待ち','審査テスト・却下済み','審査テスト・テキストのみ'][index];
    const id = '00000000-0000-4000-8000-00000000001'+index;
    const first = {'活動名':name,'ロゴ':asset('logo'),'アー写':asset('photo'),'アイコン':asset('icon'),'ロゴ配置位置':'アー写に重ねない','コメント':'初版。イベント出演を開始しました。'};
    const second={...first,'コメント':'第2版。公式サイトを追加しました。','リンク一覧':JSON.stringify([{type:'website',url:'https://example.com/'}])};
    const third=index===2 ? {...second,'コメント':'第3版。公式サイトと出演予定を公開しました。'} : {...second,'コメント':index?'第3版。ロゴの配置を変更しました（却下済み）。':'第3版。ロゴを右下に移動し、アー写とアイコンを切り抜きました。',
      'ロゴ配置位置':index?'v2:0.25,0.15,0.36,345':'v2:0.76,0.7,0.24,12',
      '画像表示切り抜き':JSON.stringify({'アー写':[8,12,8,0],'アイコン':[10,10,10,10]})};
    const versions=[first,second,third];
    const history=versions.map((band,at)=>({band,revision:at+1,status:at===2?status:'approved',at:'2026-12-'+(10+at)+'T12:00:00Z'})).reverse();
    const votes=status==='rejected' ? [{actor:'seed-admin',action:'reject',weight:2},{actor:'seed-mod',action:'reject',weight:1}] : [{actor:'seed-mod',action:'approve',weight:1}];
    return {id,name,status,revision:3,band:third,published:second,history,votes};
  });
}
function previewModeration(target,body){
  let records;
  try{records=JSON.parse(localStorage.getItem(moderationKey)||'null')}catch{}
  if(!Array.isArray(records))records=[];
  const editingRecords=previewRecords.map(record=>({
    id:record.id,name:record.band['活動名'],status:record.status,revision:record.revision,band:record.band,
    published:record.status==='approved'?record.band:null,votes:[],
    history:[{revision:record.revision,status:record.status,band:record.band,at:new Date().toISOString()}],
  }));
  for(const fixture of [...moderationFixtures(),...editingRecords]){
    const index=records.findIndex(record=>record.id===fixture.id);
    if(index<0)records.push(fixture);
    else if(fixture.revision>records[index].revision){
      const old=records[index];
      records[index]={...fixture,published:fixture.published||old.published,history:[...fixture.history,...old.history]};
    }
  }
  const summary=record=>{
    const count=action=>record.votes.filter(vote=>vote.action===action).reduce((total,vote)=>total+vote.weight,0);
    return '承認 '+count('approve')+'/3、却下 '+count('reject')+'/3';
  };
  const summarize=({id,name,status,revision})=>({id,name,status,revision});
  const id=body?.registrationId||target.searchParams.get('registrationId');
  if(!id)return {records:records.map(summarize)};
  const record=records.find(row=>row.id===id);
  if(!record)throw Error('登録が見つかりません。');
  if(body?.action){
    if(body.revision!==record.revision)throw Error('版が更新されています。');
    if(body.action==='reopen'){
      if(previewRole!=='admin')throw Error('再承認は管理人のみ実行できます。');
      if(record.status!=='rejected')throw Error('却下済みの版を選んでください。');
      record.revision++;
      record.status='pending';
      record.votes=[];
    }else{
      if(!['approve','reject'].includes(body.action)||record.status!=='pending')throw Error('承認待ちの版を選んでください。');
      record.votes=record.votes.filter(vote=>vote.actor!==previewUserId);
      record.votes.push({actor:previewUserId,action:body.action,weight:previewRole==='admin'?2:1});
      if(record.votes.filter(vote=>vote.action===body.action).reduce((sum,vote)=>sum+vote.weight,0)>=3){
        record.status=body.action==='approve'?'approved':'rejected';
        if(record.status==='approved')record.published=record.band;
      }
    }
    if(record.history[0]?.revision!==record.revision||record.history[0]?.status!==record.status){
      record.history.unshift({revision:record.revision,status:record.status,at:new Date().toISOString(),band:record.band});
    }
    localStorage.setItem(moderationKey,JSON.stringify(records));
    return {status:record.status,revision:record.revision,summary:summary(record)};
  }
  const page=Math.max(1,Number(target.searchParams.get('page'))||1),start=(page-1)*12;
  const history=record.history.slice(start,start+12).map((entry,index)=>({
    ...entry,previous:record.history.slice(start+index+1).find(previous=>previous.revision<entry.revision)?.band||null,
  }));
  return {pages:Math.ceil(record.history.length/12),page,canReopen:previewRole==='admin',
    history,record:{...summarize(record),band:record.band,published:record.published,summary:summary(record)}};
}
window.VBD_PREVIEW_API = async (path, body) => {
  const target=new URL(path,'https://preview.invalid');path=target.pathname;
  const managed=previewRole==='admin'&&(path==='/api/me'?target.searchParams.get('mode'):body?.mode)!=='user';
  if(path==='/api/moderation'){
    if(!previewCanModerate)throw Error('モデレーションの権限がありません。');
    if(!previewConsented())throw Error('登録時の同意事項への同意が必要です。');
    return previewModeration(target,body);
  }
  if (path === '/api/me') return { suggestionBands:previewRecords.filter(record=>record.status!=='deleted').map(record=>record.band),userId:previewUserId,...(managed?{users:[{id:previewUserId,username:'preview_admin',displayName:'テスト管理人'},{id:'222222222222222222',username:'preview_user',displayName:'テスト登録者'},{id:'333333333333333333',username:'preview_other',displayName:'テスト登録者'}]}:{}),role:managed?'admin':'user',canManage:previewRole==='admin',canModerate:previewCanModerate,records: previewConsented()?structuredClone(previewRecords.filter(record=>record.status!=='deleted'&&(managed||record.owner==='self')).map(record=>({...record,...(managed?{registrationSource:record.ownershipType==='admin'?'admin':record.ownerUserIds?.length||record.owner==='self'?'user':record.source||'form',ownershipType:record.ownershipType||(record.owner==='self'?'user':record.source==='admin'?'admin':'unassigned'),ownerUserIds:record.ownerUserIds||(record.owner==='self'?[previewUserId]:[]),ownershipVersion:record.ownershipVersion||0,ownershipAudit:record.ownershipAudit||[]}:{} )}))):[], consentRequired:!previewConsented(),termsVersion:previewTermsVersion,csrf: 'local-preview', limits: previewLimits };
  if(path==='/api/consent'){
    if(body?.accepted!==true||body.version!==previewTermsVersion)throw Error('同意事項を確認してください。');
    localStorage.setItem(previewConsentKey,previewTermsVersion);return {ok:true};
  }
  if(path!=='/api/logout'&&!previewConsented())throw Error('登録時の同意事項への同意が必要です。');
  if(path==='/api/recruitment'){
    const bandId=body?body.bandId:target.searchParams.get('bandId');
    const band=previewRecords.find(record=>record.id===bandId&&record.status!=='deleted'&&
      (record.ownerUserIds|| (record.owner==='self'?[previewUserId]:[])).includes(previewUserId));
    if(bandId&&!band)throw Error('このバンドの編集権限がありません。');
    const key='vbd-preview-recruitment:'+(bandId||previewUserId);
    const sample=bandId==='00000000-0000-4000-8000-000000000001'?[{
      id:'00000000-0000-4000-8000-000000000101',revision:1,comment:'VRChatで月1回ほどライブを行います。',
      requirements:['週末に活動できる'],welcome:['ライブ配信経験あり'],deadline:'',status:'draft',
      schedule:'土曜 21時ごろ',contactUrl:'https://example.com/contact'
    }]:[];
    const records=JSON.parse(sessionStorage.getItem(key)||JSON.stringify(sample));
    if(!body){
      const profile=bandId?JSON.parse(sessionStorage.getItem('vbd-preview-recruitment:'+previewUserId)||'[]')[0]:null;
      const attributes=profile?.available===true&&profile?.listed===true?profile.attributes||[]:[];
      return {ok:true,records:records.slice(0,1),suggestions:[...new Set(['週末に活動できる','ライブ配信経験あり',...attributes])]};
    }
    const index=records.findIndex(record=>record.id===body.id);
    if((records.length&&index!==0)||body.revision!==(records[index]?.revision||0))throw Error('別の画面で更新されています。');
    const record={...body.draft,id:body.id,revision:body.revision+1};
    if(!bandId){
      const previous=records[index];
      record.listed=record.available===true&&record.listed===true;
      const legacyUnlist=previous?.available===true&&previous?.listed===true&&!previous.contactUrl?.trim()&&!record.listed;
      if(!record.contactUrl?.trim()&&!legacyUnlist)throw Error('個人プロフィールの連絡先リンクを入力してください。');
    }
    if(bandId&&record.status==='published'&&!String(band.band['募集パート']||'').trim()
      .replace(/(^|[,、，。\s/／])その他\s*[:：]\s*/gu,'$1').split(/[,、，。\s/／]+/u).some(part=>part&&part!=='なし')){
      throw Error('募集パートを設定してから募集要項を公開してください。');
    }
    if(index<0)records.push(record);else records[index]=record;
    sessionStorage.setItem(key,JSON.stringify(records));
    return {ok:true,record};
  }
  if(path==='/api/assign-owner'){
    if(!managed)throw Error('管理人専用の操作です。');
    if(!(body.ownerId==='admin'||/^\d{10,25}$/.test(body.ownerId||'')))throw Error('DiscordユーザーIDを確認してください。');
    const record=previewRecords.find(item=>item.id===body.registrationId);if(!record||record.status==='deleted')throw Error('登録が見つかりません。');
    if(record.lastOwnershipRequest!==body.requestId){
      if(record.revision!==body.revision||(record.ownershipVersion||0)!==body.ownershipVersion)throw Error('所有者情報が更新されています。再読み込みしてください。');
      const saved={...record,ownershipType:body.ownerId==='admin'?'admin':'user',ownerUserIds:body.ownerId==='admin'?[]:[body.ownerId],owner:body.ownerId===previewUserId?'self':'other',ownershipVersion:(record.ownershipVersion||0)+1,lastOwnershipRequest:body.requestId,ownershipAudit:[...(record.ownershipAudit||[]),{at:new Date().toISOString(),by:previewUserId,owner:body.ownerId,previousOwners:record.ownerUserIds||(record.owner==='self'?[previewUserId]:[])}].slice(-20)};
      const next=previewRecords.map(item=>item===record?saved:item);localStorage.setItem(previewStorageKey,JSON.stringify(next));previewRecords=next;
    }
    const result=previewRecords.find(item=>item.id===body.registrationId);return {ok:true,registrationSource:result.ownershipType==='admin'?'admin':'user',ownershipType:result.ownershipType,ownerUserIds:result.ownerUserIds,ownershipVersion:result.ownershipVersion,ownershipAudit:result.ownershipAudit.slice(-5)};
  }
  if(path==='/api/delete'){
    if(!managed)throw Error('管理人専用の操作です。');
    const record=previewRecords.find(item=>item.id===body.registrationId);
    if(!record)throw Error('登録が見つかりません。');
    if(record.status==='deleted'&&record.revision===body.revision+1)return {ok:true};
    if(record.revision!==body.revision||record.status==='deleted')throw Error('登録情報が更新されています。再読み込みしてください。');
    const next=previewRecords.map(item=>item===record?{...item,status:'deleted',revision:item.revision+1}:item);
    localStorage.setItem(previewStorageKey,JSON.stringify(next));previewRecords=next;return {ok:true};
  }
  if (path === '/api/save') {
    const old = previewRecords.find(record => record.id === body.registrationId);
    if(old?.status==='deleted')throw Error('この登録は削除されています。');
    if(body.registrationId&&!old||old&&!managed&&old.owner!=='self')throw Error('このバンドを編集する権限がありません。');
    if (old && old.revision !== body.revision) throw Error('別の変更が保存されています。再読み込みしてください。');
    const saved = { ...old,id: old?.id || crypto.randomUUID(), revision: (old?.revision || 0) + 1, status: 'pending', owner:old?.owner||(managed?'other':'self'), source:managed?(old?.source||'admin'):'user', band: structuredClone(body.band) };
    const next = old ? previewRecords.map(record => record === old ? saved : record) : [...previewRecords, saved];
    if (!managed&&next.filter(record=>record.owner==='self').length > 10) throw Error('テスト登録は10件までです。');
    try { localStorage.setItem(previewStorageKey, JSON.stringify(next)); } catch { throw Error('ブラウザの保存容量が不足しています。画像を小さくするか、リンクで指定してください。'); }
    previewRecords = next;
    return {...saved,registrationSource:saved.ownershipType==='admin'?'admin':saved.ownerUserIds?.length||saved.owner==='self'?'user':saved.source};
  }
  if (path === '/api/upload-ticket') return { ticket: { field: body.field } };
  if (path === '/api/upload') return { url: 'data:image/png;base64,' + body.dataBase64 };
  if (path === '/api/logout') { location.href = '/#/VRCBandDB'; return new Promise(() => {}); }
  throw Error('テスト対象外の操作です。');
};
document.addEventListener('DOMContentLoaded', () => {
  const banner = document.createElement('p');
  banner.textContent = 'ローカルテスト：認証なし。保存はこのブラウザ内だけで、Drive・Discord・公開データには送信しません。画像もブラウザ内で保持します。';
  banner.style.cssText = 'padding:12px;background:#fff3cd;color:#332700;font-weight:bold';
  const label=document.createElement('label');label.textContent=' 確認モード：';
  const select=document.createElement('select');select.setAttribute('aria-label','確認モード');
  for(const [value,text]of [['user','通常用（ロールなし・未参加）'],['moderator','モデレーターのみ'],['admin','管理用（管理人ロール）']]){const option=document.createElement('option');option.value=value;option.textContent=text;select.append(option);}
  select.value=previewRole;select.onchange=()=>{location.search='?start=1&role='+select.value+(select.value==='user'?'':'&tab=moderation');};label.append(select);banner.append(label);
  const reset=document.createElement('button');reset.type='button';reset.textContent='初回同意を再表示';reset.onclick=()=>{localStorage.setItem(previewConsentKey,'');location.reload();};banner.append(reset);
  if(previewCanModerate){
    const resetReview=document.createElement('button');resetReview.type='button';resetReview.textContent='審査テストを初期状態に戻す';
    resetReview.onclick=()=>{localStorage.removeItem(moderationKey);location.search='?start=1&role='+previewRole+'&tab=moderation';};
    banner.append(resetReview);
  }
  document.body.prepend(banner);
});
