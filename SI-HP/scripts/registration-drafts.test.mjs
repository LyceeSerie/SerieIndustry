import assert from 'node:assert/strict'
import test from 'node:test'
import { build } from 'vite'
import { fileURLToPath } from 'node:url'

async function bundledModule(path) {
  const result = await build({ configFile: false, logLevel: 'silent', build: {
    write: false, minify: false,
    lib: { entry: fileURLToPath(new URL(path, import.meta.url)), formats: ['es'] },
  } })
  const chunk = (Array.isArray(result) ? result[0] : result).output.find(item => item.type === 'chunk')
  return import('data:text/javascript;base64,' + Buffer.from(chunk.code).toString('base64'))
}
const drafts = await bundledModule('../src/registration/drafts.ts')
const { sections, editor } = await bundledModule('../src/registration/schema.ts')

test('dynamic tag choices load as selected checkboxes and deselect without retaining a hidden free-text duplicate',()=>{
 const draft=drafts.makeDraft({'活動名':'候補テスト','サブジャンル':'ポストロック, 自由入力','属性':'独自属性'},{},{'サブジャンル':['ポストロック'],'属性':['独自属性']})
 assert.deepEqual(draft.tags['サブジャンル'],['ポストロック'])
 assert.deepEqual(draft.extras['サブジャンル'],['自由入力'])
 assert.deepEqual(draft.tags['属性'],['独自属性'])
 assert.deepEqual(draft.extras['属性'],[])
 draft.tags['サブジャンル']=[]
 assert.equal(drafts.serializeDraft(draft)['サブジャンル'],'自由入力')
})

test('explicit form groups cover all fields exactly once including the adjacent logo placement control', () => {
  const fields = [...sections.flatMap(section => section.fields), 'ロゴ配置位置']
  assert.equal(new Set(fields).size, fields.length)
  assert.deepEqual([...fields].sort(), editor.fields.filter(key=>!editor.Links.legacy.includes(key) && key!=='画像表示切り抜き').sort())
  assert.deepEqual(sections.find(section => section.id === 'members').fields, ['バンドメンバー', '募集パート'])
})

test('editable draft rows round-trip to the original storage format without changing ownership or server metadata', () => {
  const original = { 活動名: '登録テスト', メインジャンル: 'ロック, ポップ', 属性: 'VTuber, 自由属性', バンドメンバー: 'ドラム | 名前 | @account', その他SNSリンク1: '公式:https://example.com' }
  const draft = drafts.makeDraft(original, { id: 'id', revision: 2, ownerUserIds: ['owner'] })
  const band = drafts.outputDraft(draft, true)
  for (const [key, value] of Object.entries(original)) assert.equal(band[key], value)
  assert.equal(band['ロゴ配置位置'], 'アー写に重ねない')
  assert.deepEqual(draft.ownerUserIds, ['owner'])
  assert.equal(draft.revision, 2)
  assert.equal(band.id, undefined)
  assert.throws(() => drafts.outputDraft(draft, false), /必須/)
  draft.links[1].url = ''
  assert.throws(() => drafts.serializeDraft(draft), /リンク1/)
})

test('management draft guard recognizes saved duplicates but ignores unsaved drafts and deleted records',()=>{
  const saved=drafts.makeDraft({活動名:' Ｔｅｓｔ　Band '},{id:'saved'})
  assert.equal(drafts.hasDuplicateSavedBand('test band',[saved]),true)
  assert.equal(drafts.hasDuplicateSavedBand('different',[saved]),false)
  assert.equal(drafts.hasDuplicateSavedBand('test band',[{...saved,id:undefined}]),false)
  assert.equal(drafts.hasDuplicateSavedBand('test band',[{...saved,status:'deleted'}]),false)
})

const { bandAvatar } = await bundledModule('../src/band-avatar.ts')
test('band avatar fills missing images in priority order without checking availability', () => {
  const image = name => ({url:`https://example.com/${name}.png`,source:name})
  const band = {icon:image('icon'),logo:image('logo'),photo:image('photo'),links:[{url:'https://x.com/band_name'}],members:[{twitterId:''},{twitterId:'member_one'},{twitterId:'member_two'}]}
  assert.equal(bandAvatar(band),band.icon)
  band.icon=null
  assert.equal(bandAvatar(band),band.logo)
  band.logo=null
  assert.equal(bandAvatar(band),band.photo)
  band.photo=null
  assert.match(bandAvatar(band).url,/x\/band_name\?fallback=false$/)
  band.links=[{url:'https://x.com.evil.example/fake'},{url:'https://x.com/intent'},{url:'invalid'}]
  assert.match(bandAvatar(band).url,/x\/member_one\?fallback=false$/)
  band.members=[]
  assert.equal(bandAvatar(band),null)
})

test('variable link drafts retain input order, explicit clears, custom titles, and links from an older session',()=>{
  assert.deepEqual(drafts.makeDraft({}).links.map(r=>r.type),['x','youtube','vrc'])
  const old={'活動名':'旧登録','SNSリンク（X/Twitter）':'@band','その他SNSリンク1':'tIkToK：https://www.tiktok.com/@example'}
  const draft=drafts.makeDraft(old)
  assert.deepEqual(draft.links.map(r=>r.type),['x','tiktok','youtube','vrc'])
  const restored=drafts.restoreDraftContent({...draft,links:{'その他SNSリンク1':{title:'入力途中',url:''}}})
  assert.equal(restored.links.at(-1).label,'入力途中')
  draft.links.unshift({type:'instagram',url:'https://www.instagram.com/example/',label:''})
  draft.links.push({type:'booth',label:'物販ページ',url:'https://example.booth.pm/'})
  const saved=drafts.outputDraft(draft,true)
  assert.deepEqual(saved['リンク一覧'].map(r=>r.type),['instagram','x','tiktok','booth'])
  assert.deepEqual(drafts.makeDraft(saved).links,[{type:'x',label:'',url:''},...saved['リンク一覧'],{type:'youtube',label:'',url:''},{type:'vrc',label:'',url:''}])
  draft.links=[]
  assert.deepEqual(drafts.outputDraft(draft,true)['リンク一覧'],[])
})
