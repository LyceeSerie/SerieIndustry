import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import ts from 'typescript'

test('sticky mobile list fits below headers and follows the visual viewport; listeners are removed',()=>{
  const source=readFileSync(new URL('../src/use-visible-scroll-height.ts',import.meta.url),'utf8')
  const code=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText
  const lifecycle={},listeners=new Map(),viewportListeners=new Map(),frames=new Map(),style=new Map()
  let top=125,sequence=0
  const viewport={height:700,offsetTop:0,addEventListener:(name,fn)=>viewportListeners.set(name,fn),removeEventListener:name=>viewportListeners.delete(name)}
  const window={innerHeight:800,visualViewport:viewport,addEventListener:(name,fn)=>listeners.set(name,fn),removeEventListener:name=>listeners.delete(name)}
  const api={}
  new Function('require','exports','window','requestAnimationFrame','cancelAnimationFrame',code)(()=>({onMounted:fn=>lifecycle.mount=fn,onUnmounted:fn=>lifecycle.unmount=fn,onUpdated:fn=>lifecycle.update=fn}),api,window,fn=>{frames.set(++sequence,fn);return sequence},id=>frames.delete(id))
  assert.equal(api.visibleScrollHeight(125,700),575)
  assert.equal(api.visibleScrollHeight(0,700),700)
  assert.equal(api.visibleScrollHeight(-20,700),700)
  assert.equal(api.visibleScrollHeight(125,500,50),425)
  assert.equal(api.visibleScrollHeight(800,700),0)
  function flush(){const tasks=[...frames.values()];frames.clear();tasks.forEach(fn=>fn())}
  api.useVisibleScrollHeight({value:{getBoundingClientRect:()=>({top}),style:{setProperty:(key,value)=>style.set(key,value)}}})
  lifecycle.mount();flush()
  assert.equal(style.get('--db-visible-list-height'),'575px')
  top=0;listeners.get('scroll')();flush()
  assert.equal(style.get('--db-visible-list-height'),'700px')
  viewport.height=600;viewportListeners.get('resize')();flush()
  assert.equal(style.get('--db-visible-list-height'),'600px')
  lifecycle.update();lifecycle.unmount()
  assert.equal(frames.size,0);assert.equal(listeners.size,0);assert.equal(viewportListeners.size,0)
})
