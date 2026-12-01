import eventEditorSettings from './config/event-editor.json' with { type: 'json' }
import { t } from './i18n/ui-text.mjs'
export const eventPlaces=['VRChat','Cluster','リアル','その他']
export function japanDate(value=new Date()){return new Date(new Date(value).getTime()+9*3600000).toISOString().slice(0,10)}
export function toJapanInput(value){return new Date(new Date(value).getTime()+9*3600000).toISOString().slice(0,16)}
export function fromJapanInput(value){
 if(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value))throw Error('日時を入力してください。')
 const date=new Date(value+':00+09:00');if(!Number.isFinite(date.getTime())||toJapanInput(date)!==value)throw Error('日時を確認してください。')
 return date.toISOString()
}
/** Editor inputs are Japanese local time, independently of the browser's time zone. */
export function defaultEventEnd(starts){
 return toJapanInput(new Date(Date.parse(fromJapanInput(starts))+eventEditorSettings.defaultDurationHours*3600000))
}
export function defaultEventTimes(now=new Date()){
 const starts=japanDate(now)+'T'+eventEditorSettings.defaultStartTime
 return {starts,ends:defaultEventEnd(starts)}
}
export function eventDateRangeError(startsAt,endsAt){
 const start=Date.parse(startsAt),end=Date.parse(endsAt)
 return !Number.isFinite(start)||!Number.isFinite(end)||end<=start?t('registration.eventEndAfterStart'):''
}
