import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { parse, compileScript } from '@vue/compiler-sfc'
import { parse as parseTemplate } from '@vue/compiler-dom'
import ts from 'typescript'
import * as Vue from 'vue'
import * as events from '../src/band-events.mjs'
import * as messages from '../src/i18n/ui-text.mjs'

const read = name => readFileSync(new URL(name, import.meta.url), 'utf8')

test('operation log remains visible outside either tab and band save still submits the correct form', () => {
  const source = read('../src/views/BandRegistrationPage.vue')
  const tree = parseTemplate(parse(source).descriptor.template.content)
  const logs = []
  function walk(node, ancestors = []) {
    if (node.type === 1) {
      if (node.props.some(prop => prop.type === 6 && prop.name === 'class' && prop.value?.content.split(/\s+/).includes('save-notice'))) logs.push({ node, ancestors })
      for (const child of node.children) walk(child, [...ancestors, node])
    } else for (const child of node.children || []) walk(child, ancestors)
  }
  walk(tree)
  assert.equal(logs.length, 1)
  assert.equal(logs[0].ancestors.some(node => node.tag === 'form' || node.props.some(prop => prop.type === 7 && prop.name === 'show')), false)
  assert.match(source, /form="band-registration-form"/)
  assert.match(source, /<form id="band-registration-form"/)
  assert.match(source, /@notice="message\(\$event.text,\$event.error\)"/)
})

const sessionDrafts = {}; new Function('exports', ts.transpileModule(read('../src/registration/session-drafts.ts'), {compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText)(sessionDrafts)

function liveEditorComponent() {
  const descriptor = parse(read('../src/components/LiveEventEditor.vue')).descriptor
  const script = compileScript(descriptor, { id: 'event-log-test', genDefaultAs: 'Component' }).content
  const code = ts.transpileModule(script, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText
  const imports = {
    vue: { ...Vue, onMounted() {}, onUnmounted() {} },
    '../band-events.mjs': events,
    '../registration/session-drafts': sessionDrafts,
    '../i18n/ui-text.mjs': messages,
    '../use-event-clock': { useEventClock: () => Vue.ref(Date.now()) },
    './LiveEventList.vue': {},
    './SuggestionInput.vue': {},
    '../config/event-attributes.json': { default: JSON.parse(read('../src/config/event-attributes.json')) },
  }
  return new Function('require', 'exports', code + '\nreturn Component')(name => {
    assert.ok(Object.hasOwn(imports, name), name)
    return imports[name]
  }, {})
}

test('live editor forwards load, save validation and delete errors to the shared log', async () => {
  const component = liveEditorComponent()
  const notices = [], scope = Vue.effectScope(), previous = globalThis.confirm
  globalThis.confirm = () => true
  try {
    const editor = scope.run(() => component.setup({ bandId: 'id', bandName: 'name', admin: false, localPreview: false, request: async () => { throw Error('保存先に接続できません') } }, { expose() {}, emit: (_event, value) => notices.push(value) }))
    await editor.refresh()
    assert.deepEqual(notices.at(-1), { text: '保存先に接続できません', error: true })
    await editor.save()
    assert.equal(notices.at(-1).error, true)
    editor.reset()
    editor.title.value = 'テスト'
    await editor.save()
    assert.deepEqual(notices.at(-1), { text: '保存先に接続できません', error: true })
    await editor.remove({ id: 'event', revision: 1, title: 'event' })
    assert.deepEqual(notices.at(-1), { text: '保存先に接続できません', error: true })
  } finally { scope.stop(); globalThis.confirm = previous }
})

test('hidden event tab defers loading and preserves input without refetching on every tab switch', async () => {
  const component = liveEditorComponent(), scope = Vue.effectScope()
  let calls = 0
  const props = Vue.reactive({ active: false, bandId: 'first', bandName: 'name', admin: true, localPreview: false, request: async () => { calls++; return { events: [], bands: [] } } })
  try {
    const editor = scope.run(() => component.setup(props, { expose() {}, emit() {} }))
    await editor.refresh(); assert.equal(calls, 0)
    props.bandId = 'second'; await Vue.nextTick(); assert.equal(calls, 0)
    props.active = true; await Vue.nextTick(); assert.equal(calls, 1)
    editor.title.value = '未保存の入力'
    props.active = false; await Vue.nextTick()
    props.active = true; await Vue.nextTick()
    assert.equal(calls, 1); assert.equal(editor.title.value, '未保存の入力')
    props.active = false; await Vue.nextTick()
    props.bandId = 'third'; await Vue.nextTick(); assert.equal(calls, 1)
    props.active = true; await Vue.nextTick(); assert.equal(calls, 2)
  } finally { scope.stop() }
})

test('event edits preserve saved end times, while start changes set a three-hour end and invalid dates do not send',async()=>{
  const component=liveEditorComponent(),scope=Vue.effectScope(),notices=[]
  let calls=0
  try{
    const editor=scope.run(()=>component.setup({bandId:'band',bandName:'バンド',admin:false,localPreview:false,request:async()=>{calls++;return {}}},{expose(){},emit:(_event,value)=>notices.push(value)}))
    const saved={id:'event',ownerBandId:'band',title:'ライブ',place:'VRChat',startsAt:'2026-12-31T20:00:00+09:00',endsAt:'2026-12-31T21:00:00+09:00',participants:[{bandId:'band',name:'バンド'}]}
    editor.events.value=[saved]
    editor.edit(saved)
    assert.equal(editor.ends.value,'2026-12-31T21:00')
    editor.starts.value='2026-12-31T23:30'
    editor.updateEndFromStart()
    assert.equal(editor.ends.value,'2027-01-01T02:30')
    editor.ends.value='2026-12-31T21:00'
    await editor.save()
    assert.equal(calls,0)
    assert.match(notices.at(-1).text,/終了日時は開始日時より後/)
    editor.starts.value=''
    editor.updateEndFromStart()
    assert.equal(editor.ends.value,'2026-12-31T21:00')
  }finally{scope.stop()}
})

test('live event attributes suggest defaults and saved tags, and are retained on save and edit', async () => {
  const scope = Vue.effectScope()
  let submitted
  const saved = { ...events.normalizeEvent({
    id: 'previous', ownerBandId: 'band', title: '練習', place: 'VRChat',
    startsAt: new Date(Date.now()+3600000).toISOString(), endsAt: new Date(Date.now()+7200000).toISOString(),
    participants: [{ bandId: 'band', name: 'バンド' }], attributes: ['合同練習'],
  }), revision: 1 }
  try {
    const editor = scope.run(() => liveEditorComponent().setup({
      bandId: 'band', bandName: 'バンド', admin: false, localPreview: false,
      request: async (_path, body) => { submitted = body.event; return { event: { ...body.event, revision: 2 } } },
    }, { expose() {}, emit() {} }))
    editor.events.value = [saved, { ...saved, id: 'ended', startsAt: '2020-01-01T00:00:00Z',
      endsAt: '2020-01-01T01:00:00Z', attributes: ['終了済み専用タグ'] }]
    editor.showEnded.value = true
    assert.ok(editor.attributeSuggestions.value.includes('路上ライブ'))
    assert.ok(editor.attributeSuggestions.value.includes('合同練習'))
    assert.ok(!editor.attributeSuggestions.value.includes('終了済み専用タグ'))
    editor.edit(saved)
    assert.deepEqual(editor.attributes.value, ['合同練習'])
    editor.addAttribute('路上ライブ')
    editor.addAttribute('路上ライブ')
    assert.ok(!editor.attributeSuggestions.value.includes('路上ライブ'))
    await editor.save()
    assert.deepEqual(submitted.attributes, ['合同練習', '路上ライブ'])
  } finally { scope.stop() }
})


test('event draft survives repeated form recreation and cancel clears recovery', async()=>{
 const original=globalThis.sessionStorage,values=new Map()
 globalThis.sessionStorage={getItem:key=>values.get(key)||null,setItem:(key,value)=>values.set(key,value),removeItem:key=>values.delete(key)}
 const props={recoveryKey:'test:user:events:band',bandId:'band',bandName:'バンド',admin:false,localPreview:false}
 let scope=Vue.effectScope()
 try{
  let editor=scope.run(()=>liveEditorComponent().setup(props,{expose(){},emit(){}}))
  editor.restoreInput();editor.title.value='未保存イベント';editor.subtitle.value='改行\n説明';await Vue.nextTick();scope.stop()
  for(let i=0;i<2;i++){
   scope=Vue.effectScope();editor=scope.run(()=>liveEditorComponent().setup(props,{expose(){},emit(){}}));editor.restoreInput()
   assert.equal(editor.title.value,'未保存イベント');assert.equal(editor.subtitle.value,'改行\n説明')
   if(i===0)scope.stop()
  }
  editor.reset();assert.equal(values.size,0)
 }finally{scope.stop();globalThis.sessionStorage=original}
})
