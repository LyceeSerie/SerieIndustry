import assert from 'node:assert/strict'
import test from 'node:test'
import { build } from 'vite'
import { fileURLToPath } from 'node:url'
const result=await build({configFile:false,logLevel:'silent',build:{write:false,minify:false,lib:{entry:fileURLToPath(new URL('../src/image-opacity.ts',import.meta.url)),formats:['es']}}})
const chunk=(Array.isArray(result)?result[0]:result).output.find(item=>item.type==='chunk')
const {isOpaqueImage}=await import('data:text/javascript;base64,'+Buffer.from(chunk.code).toString('base64'))
test('Drive opacity probe uses the CORS-compatible direct URL and preserves transparent/unknown handling',async()=>{
 const previousImage=globalThis.Image, previousDocument=globalThis.document
 let alpha=255,source='',fail=false,loads=0
 globalThis.Image=class {naturalWidth=1;naturalHeight=1;set src(value){source=value;loads++;queueMicrotask(()=>fail?this.onerror():this.onload())}}
 globalThis.document={createElement:()=>({getContext:()=>({drawImage(){},getImageData:()=>({data:new Uint8ClampedArray([0,0,0,alpha])})})})}
 try {
  assert.equal(await isOpaqueImage('https://drive.google.com/thumbnail?id=public_123&sz=w1600'),true)
  assert.equal(source,'https://lh3.googleusercontent.com/d/public_123=w1600')
  assert.equal(await isOpaqueImage('https://drive.google.com/thumbnail?id=public_123&sz=w1600'),true)
  assert.equal(loads,1)
  assert.equal(await isOpaqueImage('https://drive.google.com/thumbnail?id=public_123&sz=w128'),true)
  assert.equal(source,'https://lh3.googleusercontent.com/d/public_123=w128')
  alpha=0
  assert.equal(await isOpaqueImage('https://example.com/transparent.png'),false)
  assert.equal(source,'https://example.com/transparent.png')
  fail=true
  assert.equal(await isOpaqueImage('https://example.com/unavailable.png'),false)
 } finally {globalThis.Image=previousImage;globalThis.document=previousDocument}
})
