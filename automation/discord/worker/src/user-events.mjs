import { defaultEventTimes, fromJapanInput, eventPlaces } from '../../../../SI-HP/src/event-input.mjs'

export const eventRegistrationChannel='1577166092034379797'
export const livePlaces=eventPlaces
export const liveAddCommand={type:1,name:'live-add',description:'自分のバンドのライブ予定を登録します',default_member_permissions:null,options:[]}
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i
export function isUserEvent(interaction){return interaction.type===2&&interaction.data?.name==='live-add'||[3,5].includes(interaction.type)&&String(interaction.data?.custom_id||'').startsWith('live:')}
export function userEventAction(interaction,env,now=Date.now()){
  if(interaction.channel_id!==(env.DISCORD_EVENT_CHANNEL_ID||eventRegistrationChannel))throw Error('ライブ予定登録用チャンネルで実行してください。')
  const actor=interaction.member.user.id
  if(interaction.type===2){
    if(interaction.data.type!==1)throw Error('コマンドを開き直してください。')
    if(interaction.data.options?.length)throw Error('/live-add を引数なしで実行してください。')
    return {kind:'user_event_start',page:1}
  }
  const match=/^live:(pick|format|save|page):([0-9]{1,7}):([0-9]{10,25}):([0-9]{10})(?::([a-f0-9-]{36}))?$/.exec(interaction.data.custom_id||'')
  if(!match||match[3]!==actor||Number(match[4])*1000<now||Number(match[4])*1000>now+16*60000)throw Error('登録画面の期限が切れたか、別の利用者の画面です。/live-add から開き直してください。')
  if(interaction.type===3){
    if(interaction.message?.author?.id!==env.DISCORD_APPLICATION_ID)throw Error('登録画面を開き直してください。')
    if(match[1]==='page'&&interaction.data.component_type===2&&Number(match[2])>=1)return {kind:'user_event_start',page:Number(match[2]),expires:Number(match[4])}
    if(interaction.data.component_type!==3||interaction.data.values?.length!==1)throw Error('選択し直してください。')
    if(match[1]==='pick'){
      const bandId=interaction.data.values[0]
      if(!uuid.test(bandId))throw Error('バンドを選び直してください。')
      return {immediate:{type:4,data:{flags:64,content:'イベントの形態を選択してください。',allowed_mentions:{parse:[]},components:[{type:1,components:[{type:3,custom_id:`live:format:0:${actor}:${match[4]}:${bandId}`,placeholder:'形態を選択',min_values:1,max_values:1,options:livePlaces.map((label,index)=>({label,value:String(index)}))}]}]}}}
    }
  }
  if(match[1]==='format'&&interaction.type===3){
    const placeIndex=interaction.data.values[0],bandId=match[5]
    if(!/^[0-3]$/.test(placeIndex)||!uuid.test(bandId||''))throw Error('形態を選び直してください。')
    const times=defaultEventTimes(new Date(now)),fields=[
      ['title','イベント名',true,150,'',undefined],
      ['starts','開始日時（日本時間）',true,16,times.starts.replace('T',' '),'YYYY-MM-DD HH:mm'],
      ['ends','終了日時（日本時間）',true,16,times.ends.replace('T',' '),'YYYY-MM-DD HH:mm'],
      ['venueName','場所名',false,150,'',undefined],
      ['venueUrl','場所リンク（https://…）',false,2048,'',undefined],
    ]
    return {modal:{type:9,data:{title:'ライブ予定登録：'+livePlaces[Number(placeIndex)],custom_id:`live:save:${placeIndex}:${actor}:${match[4]}:${bandId}`,components:fields.map(([id,label,required,max,value,placeholder])=>({type:18,label,component:{type:4,custom_id:id,style:1,required,max_length:max,value,...(placeholder?{placeholder}:{})}}))}}}
  }
  if(match[1]!=='save'||interaction.type!==5||!/^[0-3]$/.test(match[2])||!uuid.test(match[5]||''))throw Error('登録画面を開き直してください。')
  const fields={}
  if(!Array.isArray(interaction.data.components)||interaction.data.components.length!==5)throw Error('入力項目を確認してください。')
  for(const row of interaction.data.components){const field=row.component;if(row.type!==18||field?.type!==4||!['title','starts','ends','venueName','venueUrl'].includes(field.custom_id)||Object.hasOwn(fields,field.custom_id)||typeof field.value!=='string'||field.value.length>2048)throw Error('入力項目を確認してください。');fields[field.custom_id]=field.value.trim()}
  let startsAt,endsAt
  try{startsAt=fromJapanInput(fields.starts.replace(' ','T'));endsAt=fromJapanInput(fields.ends.replace(' ','T'))}catch{throw Error('日時は日本時間で YYYY-MM-DD HH:mm の形式で入力してください。')}
  if(Date.parse(endsAt)<=Date.parse(startsAt))throw Error('終了日時は開始日時より後にしてください。日付をまたぐ場合は終了日も変更してください。')
  return {kind:'user_event_save',expires:Number(match[4]),bandId:match[5],event:{title:fields.title,startsAt,endsAt,place:livePlaces[Number(match[2])],venueName:fields.venueName,venueUrl:fields.venueUrl}}
}
