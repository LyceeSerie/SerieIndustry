import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import ts from 'typescript'
const code=ts.transpileModule(readFileSync(new URL('../src/registration/session-drafts.ts',import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText
const api={};new Function('exports',code)(api)
function storage(){const values=new Map();return {get length(){return values.size},key:i=>[...values.keys()][i],getItem:k=>values.get(k)||null,setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)}}
test('draft recovery isolates users and modes, preserves incomplete input, and clears only recovery data',()=>{
 const s=storage(),a=api.draftStore(s,'u1:user'),b=api.draftStore(s,'u2:user'),admin=api.draftStore(s,'u1:admin')
 const value={band:{name:'入力途中',url:'https:'},members:[{name:'名前途中'}]}
 assert.equal(a.write(value),true);assert.deepEqual(a.read(),value);assert.equal(b.read(),null);assert.equal(admin.read(),null)
 s.setItem('other-setting','keep');api.clearSessionDrafts(s);assert.equal(a.read(),null);assert.equal(s.getItem('other-setting'),'keep')
})
test('expired, corrupt and unavailable storage fail safely; metadata is excluded',()=>{
 const s=storage(),store=api.draftStore(s,'x');s.setItem('vbd-unsaved:x',JSON.stringify({version:1,at:Date.now()-86400001,value:{}}));assert.equal(store.read(),null)
 s.setItem('vbd-unsaved:x','broken');assert.equal(store.read(),null)
 const blocked=api.draftStore({getItem(){throw Error()},setItem(){throw Error()},removeItem(){throw Error()}},'x');assert.equal(blocked.read(),null);assert.equal(blocked.write({}),false);blocked.clear()
 const content=api.editableDraft({band:{},tags:{},extras:{},members:[],links:{},csrf:'secret',ownerUserIds:['private'],role:'admin'});assert.deepEqual(Object.keys(content),['band','tags','extras','members','links'])
})
