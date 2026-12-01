import test from 'node:test'
import assert from 'node:assert/strict'
import { generateKeyPairSync, sign, randomUUID } from 'node:crypto'
import { gasHarness } from './gas-harness.mjs'
import { handleRequest, signEnvelope } from '../worker/src/index.mjs'
import { userEventAction, eventRegistrationChannel } from '../worker/src/user-events.mjs'

const actor='666666666666666666',other='777777777777777777'
function fixture(){
 const h=gasHarness()
 h.properties.EVENTS_ENABLED='true';h.properties.EVENT_SPREADSHEET_ID='events'
 h.books.events=new h.books.public.constructor();h.books.events.insertSheet('Events')
 h.context.initializeIntegration()
 const store=h.context.repository_(h.context.settings_())
 for(const [index,owner] of [[1,actor],[2,other]]){
  h.context.onBandFormSubmit({source:h.form,response:h.setResponse('response'+index,'バンド'+index)})
  const record=store.all().find(record=>record.snapshot['活動名']==='バンド'+index)
  record.ownerUserIds=[owner];store.save(record)
 }
 const keys=generateKeyPairSync('ed25519'),env={...h.properties,ADMIN_ROLE_IDS:'444444444444444444',MODERATOR_ROLE_IDS:'888888888888888888',GAS_WEBAPP_URL:'https://script.google.com/macros/s/test/exec',DISCORD_PUBLIC_KEY:keys.publicKey.export({type:'spki',format:'der'}).subarray(-32).toString('hex')}
 let sequence=900000000000000000n
 async function run(data,overrides={}){
  const interaction={type:2,id:String(++sequence),application_id:env.DISCORD_APPLICATION_ID,token:'private-test-token',guild_id:env.DISCORD_GUILD_ID,channel_id:eventRegistrationChannel,member:{roles:[],user:{id:actor}},data,...overrides}
  const body=JSON.stringify(interaction),stamp=String(Math.floor(Date.now()/1000)),signature=sign(null,Buffer.from(stamp+body),keys.privateKey).toString('hex'),tasks=[]
  let reply,gasCalls=0
  const response=await handleRequest(new Request('https://worker.test/interactions',{method:'POST',body,headers:{'X-Signature-Timestamp':stamp,'X-Signature-Ed25519':signature}}),env,{waitUntil:task=>tasks.push(task)},async(url,options)=>{
   if(url===env.GAS_WEBAPP_URL){gasCalls++;return Response.json(JSON.parse(h.context.doPost({postData:{contents:options.body}}).text))}
   reply=JSON.parse(options.body);return Response.json({})
  })
  await Promise.all(tasks)
  return {response:await response.json(),reply,gasCalls,interaction}
 }
 async function submit(input,secret=h.properties.GAS_HMAC_SECRET){
  const envelope=await signEnvelope({actorRole:'user',actorId:actor,interactionId:String(++sequence),guildId:env.DISCORD_GUILD_ID,channelId:eventRegistrationChannel,...input},secret)
  return JSON.parse(h.context.doPost({postData:{contents:JSON.stringify(envelope)}}).text)
 }
 return {h,env,run,submit,store}
}
const start={type:1,name:'live-add',options:[]}
async function openModal(f,pick){
 const format=await f.run(pick,{type:3,message:{author:{id:f.env.DISCORD_APPLICATION_ID}}})
 assert.equal(format.response.type,4)
 const menu=format.response.data.components[0].components[0]
 assert.equal(menu.options.length,4)
 return f.run({component_type:3,custom_id:menu.custom_id,values:['0']},{type:3,message:{author:{id:f.env.DISCORD_APPLICATION_ID}}})
}
function fields(overrides={}){return Object.entries({title:'本人のライブ',starts:'2026-12-01 23:00',ends:'2026-12-02 02:00',venueName:'ワールド',venueUrl:'https://vrchat.com/home/world/test',...overrides}).map(([custom_id,value])=>({type:18,component:{type:4,custom_id,value}}))}

test('roleless user selects only owned bands and creates an event through the existing public sheet service',async()=>{
 const f=fixture(),first=await f.run(start)
 assert.equal(first.response.type,5)
 const menu=first.reply.components[0].components[0]
 assert.equal(menu.options.length,1);assert.equal(menu.options[0].label,'バンド1')
 const pick={component_type:3,custom_id:menu.custom_id,values:[menu.options[0].value]}
 const opened=await openModal(f,pick)
 assert.equal(opened.response.type,9);assert.equal(opened.gasCalls,0)
 const saved=await f.run({custom_id:opened.response.data.custom_id,components:fields()},{type:5})
 assert.match(saved.reply.content,/ライブ予定を登録しました/)
 const rows=f.h.books.events.getSheetById(0).data
 assert.equal(rows[1][2],'本人のライブ')
 assert.equal(rows[1][1],menu.options[0].value)
 // Discord redelivery of the same interaction reuses the creation request ID.
 await f.run({custom_id:opened.response.data.custom_id,components:fields()},{type:5,id:saved.interaction.id})
 assert.equal(f.h.books.events.getSheetById(0).data.filter(row=>row[2]==='本人のライブ').length,1)
})

test('wrong channels, other actors, expired UI and invalid dates are rejected before GAS',async()=>{
 const f=fixture(),first=await f.run(start),menu=first.reply.components[0].components[0]
 assert.equal((await f.run(start,{channel_id:f.env.DISCORD_CHANNEL_ID})).gasCalls,0)
 const pick={component_type:3,custom_id:menu.custom_id,values:[menu.options[0].value]}
 assert.equal((await f.run(pick,{type:3,member:{roles:[],user:{id:other}}})).gasCalls,0)
 const opened=await openModal(f,pick)
 const result=await f.run({custom_id:opened.response.data.custom_id,components:fields({ends:'2026-11-30 20:00'})},{type:5})
 assert.equal(result.gasCalls,0);assert.match(result.response.data.content,/終了日時/)
 assert.throws(()=>userEventAction({...opened.interaction,data:{...pick,custom_id:menu.custom_id.replace(/\d{10}$/,'1000000000')}},f.env),/期限/)
 // Administrative commands still require the administrative role.
 assert.equal((await f.run({type:1,name:'band-edit',options:[]},{channel_id:f.env.DISCORD_COMMAND_CHANNEL_ID})).gasCalls,0)
})

test('GAS independently rejects foreign bands, changed ownership, expired submissions and notification-only secrets',async()=>{
 const f=fixture(),band=f.h.records().find(record=>record.ownerUserIds.includes(other)),own=f.h.records().find(record=>record.ownerUserIds.includes(actor))
 const input={kind:'user_event_save',bandId:band.id,expires:Math.floor(Date.now()/1000)+300,event:{title:'侵入',place:'VRChat',startsAt:'2026-12-01T20:00:00+09:00',endsAt:'2026-12-01T23:00:00+09:00'},requestId:'12345678-1234-4234-8234-123456789abc',portalAdmin:true}
 assert.equal((await f.submit(input)).code,'USER_EVENT_FORBIDDEN')
 assert.equal((await f.submit({...input,bandId:own.id,expires:1})).code,'USER_EVENT_EXPIRED')
 own.ownerUserIds=[other];f.store.save(own)
 assert.equal((await f.submit({...input,bandId:own.id})).code,'NO_OWNED_BAND')
 f.h.properties.LOCAL_NOTIFY_SECRET='different-secret-'.repeat(4)
 assert.equal((await f.submit(input,f.h.properties.LOCAL_NOTIFY_SECRET)).ok,false)
 assert.equal(f.h.books.events.getSheetById(0).getLastRow(),0)
})


test('more than 25 owned bands show page controls without adding slash-command arguments',async()=>{
 const f=fixture(),base=f.h.records().find(record=>record.ownerUserIds.includes(actor))
 for(let i=0;i<26;i++)f.store.save({...JSON.parse(JSON.stringify(base)),id:randomUUID(),responseId:'additional-'+i,snapshot:{...base.snapshot,活動名:'追加'+i}})
 const first=await f.run(start)
 assert.equal(first.reply.components[0].components[0].options.length,25)
 assert.equal(first.reply.components[1].components[0].disabled,true)
 const next=first.reply.components[1].components[1]
 const second=await f.run({component_type:2,custom_id:next.custom_id},{type:3,message:{author:{id:f.env.DISCORD_APPLICATION_ID}}})
 assert.equal(second.response.type,6)
 assert.equal(second.reply.components[0].components[0].options.length,2)
 assert.equal(second.reply.components[1].components[1].disabled,true)
 assert.match(second.reply.content,/2\/2/)
})
