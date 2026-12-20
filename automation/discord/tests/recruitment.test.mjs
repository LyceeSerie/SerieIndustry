import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { test } from 'node:test'
import { gasHarness } from './gas-harness.mjs'

test('recruitment registration is private, scoped to the owner, and revision checked', () => {
  const { context, books } = gasHarness()
  const actorId = '111111111111111111'
  const other = '222222222222222222'
  const bandId = randomUUID()
  const band = { id: bandId, ownerUserIds: [actorId], status: 'approved', approvedSnapshot: {'サブジャンル':'オルタナティヴ／シューゲイザー','募集パート':'ドラム'} }
  const otherBand = { id: randomUUID(), ownerUserIds: [other], status: 'approved', approvedSnapshot: {} }
  const store = { all: () => [band,otherBand] }
  const cfg = { PORTAL_ENABLED: 'true', REVIEW_SPREADSHEET_ID: 'review' }
  const sessions = new Map([[actorId,randomUUID()],[other,randomUUID()]])
  const call = (actor, kind, input = {}) => context.portalOperation_({
    actorRole: 'user', actorId: actor, sessionId: sessions.get(actor), kind, ...input,
  }, cfg, store)
  for (const user of [actorId,other]) call(user,'portal_session',{expires:Date.now()+60000})
  assert.throws(() => call(actorId,'portal_recruitment_read',{bandId:''}), /PORTAL_CONSENT_REQUIRED/)
  for (const user of [actorId,other]) call(user,'portal_consent',{accepted:true,version:'2026-11-21-v1'})
  assert.equal(call(actorId,'portal_recruitment_read',{bandId:''}).records.length,0)
  const profile = { name:'テスト奏者',parts:['ドラム','パーカッション','ドラム'],schedule:'',description:'',referenceUrl:'https://example.com/reference',contactUrl:'https://example.com/profile/contact',available:false,mainGenres:['ロック','ジャズ／フュージョン'],subgenres:['オルタナティヴ','シューゲイザー'],attributes:['フルトラ','フルトラ','初心者歓迎'] }
  assert.throws(() => call(actorId,'portal_recruitment_save',{bandId:'',revision:0,draft:{...profile,parts:[]}}), /PORTAL_INVALID_REQUEST/)
  assert.throws(() => call(actorId,'portal_recruitment_save',{bandId:'',revision:0,draft:{...profile,referenceUrl:'javascript:alert(1)'}}), /PORTAL_INVALID_REQUEST/)
  assert.throws(() => call(actorId,'portal_recruitment_save',{bandId:'',revision:0,draft:{...profile,contactUrl:'javascript:alert(1)'}}), /INVALID_RECRUITMENT_CONTACT/)
  assert.throws(() => call(actorId,'portal_recruitment_save',{bandId:'',revision:0,draft:{...profile,contactUrl:''}}), /PROFILE_CONTACT_REQUIRED/)
  assert.throws(() => call(actorId,'portal_recruitment_save',{bandId:'',revision:0,draft:{...profile,subgenres:['未登録ジャンル']}}), /INVALID_PROFILE_GENRE/)
  const savedProfile = call(actorId,'portal_recruitment_save',{bandId:'',revision:0,draft:profile}).record
  assert.equal(savedProfile.available,false)
  assert.equal(savedProfile.revision,1)
  assert.equal(call(other,'portal_recruitment_read',{bandId:''}).records.length,0)
  const publicMusicians = () => context.publicMusicians_(cfg).musicians
  const bandSuggestions = () => Array.from(call(other,'portal_recruitment_read',{bandId:otherBand.id}).suggestions)
  call(actorId,'portal_recruitment_save',{bandId:'',revision:1,draft:{...profile,available:true}})
  assert.equal(publicMusicians().length,0)
  assert.deepEqual(bandSuggestions(),[])
  call(actorId,'portal_recruitment_save',{bandId:'',revision:2,draft:{...profile,available:true,listed:true}})
  assert.equal(publicMusicians()[0].name,profile.name)
  assert.equal(publicMusicians()[0].referenceUrl,profile.referenceUrl)
  assert.equal(publicMusicians()[0].contactUrl,profile.contactUrl)
  assert.deepEqual(Array.from(publicMusicians()[0].mainGenres),profile.mainGenres)
  assert.deepEqual(Array.from(publicMusicians()[0].subgenres),profile.subgenres)
  assert.deepEqual(Array.from(publicMusicians()[0].attributes),['フルトラ','初心者歓迎'])
  assert.deepEqual(bandSuggestions().sort(),['フルトラ','初心者歓迎'].sort())
  assert.deepEqual(Array.from(publicMusicians()[0].parts),['ドラム','パーカッション'])
  assert.deepEqual(Object.keys(publicMusicians()[0]).sort(),['name','parts','schedule','description','referenceUrl','contactUrl','mainGenres','subgenres','attributes'].sort())
  const unlisted = call(actorId,'portal_recruitment_save',{bandId:'',revision:3,draft:{...profile,available:false,listed:true}})
  assert.equal(unlisted.record.listed,false)
  assert.equal(publicMusicians().length,0)
  assert.deepEqual(bandSuggestions(),[])
  const oldProfile={...profile,id:'profile',revision:1,available:true,listed:true,part:'ドラム、パーカッション',videoUrl:'https://example.com/video',audioUrl:'https://example.com/audio',attributes:[]}
  delete oldProfile.referenceUrl
  delete oldProfile.parts
  const musiciansSheet=books.review.getSheetByName('MusicianProfiles')
  musiciansSheet.appendRow([other,'profile',JSON.stringify(oldProfile)])
  assert.equal(publicMusicians()[0].referenceUrl,oldProfile.videoUrl)
  oldProfile.videoUrl=''
  musiciansSheet.getRange(3,3,1,1).setValues([[JSON.stringify(oldProfile)]])
  const migrated=call(other,'portal_recruitment_read',{bandId:''}).records[0]
  assert.equal(migrated.referenceUrl,oldProfile.audioUrl)
  assert.deepEqual(Array.from(migrated.parts),['ドラム','パーカッション'])
  assert.equal(migrated.audioUrl,undefined)
  call(other,'portal_recruitment_save',{bandId:'',revision:1,draft:{...migrated,referenceUrl:''}})
  assert.equal(publicMusicians()[0].referenceUrl,'')
  musiciansSheet.getRange(3,3,1,1).setValues([[JSON.stringify({...oldProfile,contactUrl:''})]])
  assert.equal(publicMusicians().length,1)
  const legacyUnlist={bandId:'',revision:1,draft:{...migrated,contactUrl:'',listed:false}}
  assert.equal(call(other,'portal_recruitment_save',legacyUnlist).record.listed,false)
  assert.equal(publicMusicians().length,0)
  assert.equal(call(other,'portal_recruitment_save',legacyUnlist).record.revision,2)
  assert.throws(()=>call(other,'portal_recruitment_save',{...legacyUnlist,revision:2,draft:{...legacyUnlist.draft,listed:true}}),/PROFILE_CONTACT_REQUIRED/)
  const draft = { comment:'ドラマー募集',requirements:['週末に活動できる','週末に活動できる'],welcome:['ライブ配信経験あり'],deadline:'',status:'draft',schedule:'土曜 21時ごろ',contactUrl:'https://example.com/contact' }
  const submission = { bandId, id:randomUUID(), revision:0, draft }
  assert.throws(() => call(other,'portal_recruitment_save',{...submission,portalAdmin:true}), /PORTAL_FORBIDDEN/)
  assert.throws(() => call(actorId,'portal_recruitment_save',{...submission,draft:{...draft,contactUrl:'javascript:alert(1)'}}), /INVALID_RECRUITMENT_CONTACT/)
  assert.equal(call(actorId,'portal_recruitment_save',submission).record.revision,1)
  assert.equal(call(actorId,'portal_recruitment_save',submission).record.requirements.length,1)
  assert.equal(call(actorId,'portal_recruitment_save',submission).record.revision,1)
  assert.throws(() => call(actorId,'portal_recruitment_save',{...submission,id:randomUUID()}), /STALE_RECRUITMENT/)
  assert.equal(call(other,'portal_recruitment_read',{bandId:otherBand.id}).suggestions.length,0)
  const publicListings = () => context.publicRecruitment_(bandId,cfg,store).listings
  const publicSummaries = () => JSON.parse(JSON.stringify(context.publicRecruitmentSummaries_(cfg,store).summaries))
  assert.equal(publicListings().length,0)
  assert.deepEqual(publicSummaries(),[])
  assert.throws(() => call(actorId,'portal_recruitment_save',{...submission,draft:{...draft,comment:'古い編集'}}), /STALE_RECRUITMENT/)
  call(actorId,'portal_recruitment_save',{...submission,revision:1,draft:{...draft,status:'published'}})
  assert.equal(publicListings()[0].comment,draft.comment)
  assert.equal(publicListings()[0].schedule,draft.schedule)
  assert.equal(publicListings()[0].contactUrl,draft.contactUrl)
  assert.equal(publicListings()[0].welcome[0],draft.welcome[0])
  assert.deepEqual(Array.from(call(other,'portal_recruitment_read',{bandId:otherBand.id}).suggestions).sort(),[draft.requirements[0],draft.welcome[0]].sort())
  assert.deepEqual(Array.from(call(other,'portal_recruitment_read',{bandId:''}).suggestions),Array.from(call(other,'portal_recruitment_read',{bandId:otherBand.id}).suggestions))
  assert.equal(publicListings()[0].revision,undefined)
  assert.deepEqual(publicSummaries(),[{bandId,schedule:draft.schedule,attributes:[draft.requirements[0],draft.welcome[0]]}])
  for(const emptyParts of ['', '、 ', 'なし、その他：']){
    band.approvedSnapshot['募集パート'] = emptyParts
    assert.equal(publicListings().length,0)
    assert.deepEqual(publicSummaries(),[])
    assert.deepEqual(bandSuggestions(),[])
    assert.throws(() => call(actorId,'portal_recruitment_save',{...submission,revision:2,draft:{...draft,status:'published'}}), /RECRUITMENT_PART_REQUIRED/)
  }
  band.approvedSnapshot = null
  assert.equal(publicListings().length,0)
  assert.deepEqual(publicSummaries(),[])
  assert.equal(call(other,'portal_recruitment_read',{bandId:otherBand.id}).suggestions.length,0)
  assert.throws(() => call(actorId,'portal_recruitment_save',{...submission,revision:2,draft:{...draft,status:'published'}}), /RECRUITMENT_BAND_UNPUBLISHED/)
  band.approvedSnapshot = {'募集パート':'ドラム'}
  call(actorId,'portal_recruitment_save',{...submission,revision:2,draft:{...draft,status:'published',deadline:'2000-01-01'}})
  assert.equal(publicListings().length,0)
  assert.deepEqual(publicSummaries(),[])
  assert.equal(call(actorId,'portal_recruitment_save',{...submission,revision:3,draft:{...draft,status:'closed'}}).record.revision,4)
  assert.equal(publicListings().length,0)
  band.ownerUserIds = [other]
  assert.throws(() => call(actorId,'portal_recruitment_read',{bandId}), /PORTAL_FORBIDDEN/)
  assert.equal(call(other,'portal_recruitment_read',{bandId}).records[0].status,'closed')
  assert.equal(books.public.getSheets().length,1)
  assert.equal(books.public.getSheetByName('Approved').getLastRow(),0)
})
