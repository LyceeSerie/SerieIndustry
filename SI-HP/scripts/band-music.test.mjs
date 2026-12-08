import test from 'node:test'
import assert from 'node:assert/strict'
import { clampMusicPosition, clampMusicSize, musicState, musicCandidates, createMusicQueue } from '../src/band-music.mjs'
const bands=[{id:'a',name:'A',youtubeVideoId:'M7lc1UVf-VE'},{id:'b',name:'B',youtubeVideoId:'aqz-KE-bpKQ'},{id:'c',name:'C',youtubeVideoId:'jNQXAC9IVRw'}]

test('duplicate queue entries have independent IDs and can be moved, selected and removed individually',()=>{
  const state=musicState(),queue=createMusicQueue(state,()=>0)
  assert.equal(queue.add({id:'none',name:'none'}),'noVideo')
  queue.add(bands[0]);queue.add({...bands[0],id:'alias'});queue.add(bands[1])
  assert.equal(new Set(state.pending.map(item=>item.id)).size,3)
  const first=state.pending[0].id,alias=state.pending[1].id
  queue.move(alias,-1)
  assert.deepEqual(state.pending.map(item=>item.bandId),['alias','a','b'])
  queue.remove(first)
  assert.deepEqual(state.pending.map(item=>item.bandId),['alias','b'])
  queue.playQueued(alias)
  assert.equal(state.current.bandId,'alias');assert.equal(state.pending.length,1)
  assert.equal(queue.add(bands[0]),'added')
  assert.equal(queue.next(bands).bandId,'b');assert.equal(queue.next(bands).bandId,'a')
})

test('random completes a unique round and avoids repeats at the round boundary',()=>{
  const state=musicState(),queue=createMusicQueue(state,()=>0)
  const ids=[queue.startRandom(bands).videoId,queue.next(bands).videoId,queue.next(bands).videoId]
  assert.equal(new Set(ids).size,3)
  assert.notEqual(queue.next(bands).videoId,ids.at(-1))
  assert.equal(musicCandidates([...bands,{...bands[0],id:'duplicate'},{id:'bad',name:'bad',youtubeVideoId:'bad'}]).length,3)
})

test('zero/one candidates and all failures stop; manual retry is explicit and close preserves the pending queue',()=>{
  const state=musicState(),queue=createMusicQueue(state,()=>0)
  assert.equal(queue.startRandom([]),null)
  assert.equal(queue.startRandom([bands[0]]).bandId,'a')
  assert.equal(queue.next([bands[0]]),null)
  assert.equal(queue.startRandom([bands[0]]).bandId,'a')
  queue.fail(bands);queue.fail(bands);assert.equal(queue.fail(bands),null)
  assert.equal(queue.next(bands),null)
  queue.add(bands[0]);assert.equal(queue.playQueued(state.pending[0].id).bandId,'a')
  queue.add(bands[1]);queue.close()
  assert.equal(state.current,null);assert.equal(state.randomEnabled,false)
  assert.equal(state.pending.length,1)
})

test('direct play preserves waiting copies; exhausting a manual queue stops without random playback',()=>{
  const state=musicState(),queue=createMusicQueue(state)
  queue.add(bands[0]);queue.add(bands[1])
  queue.play(bands[1])
  assert.equal(state.current.bandId,'b');assert.equal(state.pending.length,2)
  assert.equal(queue.next(bands).bandId,'a');assert.equal(queue.next(bands).bandId,'b');assert.equal(queue.next(bands),null)
})

test('bulk queue keeps result order and duplicate/current videos, skips only invalid videos, and never interrupts playback',()=>{
  const state=musicState(),queue=createMusicQueue(state)
  queue.play(bands[0])
  assert.deepEqual(queue.addAll([bands[0],bands[1],{...bands[1],id:'alias'},bands[2],{id:'none',name:'None'}]),{added:4,skipped:1})
  assert.equal(state.current.bandId,'a')
  assert.deepEqual(state.pending.map(row=>row.bandId),['a','b','alias','c'])
})
test('player sizing stays within viewport and reserves the minimum visible video dimensions',()=>{
  assert.deepEqual(clampMusicSize(9999,9999,1280,900,140),{width:1248,videoHeight:728})
  assert.deepEqual(clampMusicSize(10,10,390,844,140),{width:264,videoHeight:200})
  assert.deepEqual(clampMusicSize(480,250,320,640,140),{width:288,videoHeight:250})
})

test('window movement clamps to screen edges and keeps the title accessible in a short viewport',()=>{
  assert.deepEqual(clampMusicPosition(-100,-100,480,300,1200,800),{right:8,bottom:8})
  assert.deepEqual(clampMusicPosition(9999,9999,480,300,1200,800),{right:712,bottom:492})
  assert.deepEqual(clampMusicPosition(16,12,280,500,320,400),{right:16,bottom:-108})
})


test('drag reorder moves an individual queue copy to the target row and ignores missing rows',()=>{
 const state=musicState(),queue=createMusicQueue(state)
 queue.add(bands[0]);queue.add(bands[1]);queue.add(bands[0]);queue.add(bands[2])
 const ids=state.pending.map(item=>item.id)
 queue.moveTo(ids[0],ids[2]);assert.deepEqual(state.pending.map(item=>item.id),[ids[1],ids[2],ids[0],ids[3]])
 queue.moveTo(ids[3],ids[1]);assert.deepEqual(state.pending.map(item=>item.id),[ids[3],ids[1],ids[2],ids[0]])
 queue.moveTo('missing',ids[0]);queue.moveTo(ids[0],'missing');queue.moveTo(ids[0],ids[0]);assert.equal(state.pending.length,4)
 assert.equal(new Set(state.pending.map(item=>item.id)).size,4)
})


test('random ignores queued videos, starts from filtered results immediately and preserves the manual queue',()=>{
 const state=musicState(),queue=createMusicQueue(state,()=>0)
 queue.add(bands[0]);queue.add(bands[0]);queue.play(bands[0])
 const pending=state.pending.map(row=>row.id)
 assert.equal(queue.startRandom([bands[1],bands[2]]).bandId,'b')
 assert.equal(queue.next([bands[1],bands[2]]).bandId,'c')
 assert.equal(queue.next([bands[1],bands[2]]).bandId,'b')
 assert.deepEqual(state.pending.map(row=>row.id),pending)
 queue.playQueued(pending[0]);assert.equal(state.randomEnabled,false);assert.equal(state.current.bandId,'a')
 assert.equal(queue.next(bands).bandId,'a')
 assert.equal(queue.startRandom([]),null);assert.equal(state.pending.length,0)
})


test('each random click redraws, retries failed candidates and reloads even a single result',()=>{
 const state=musicState(),queue=createMusicQueue(state,()=>0)
 queue.add(bands[2]);const pending=state.pending[0].id
 const first=queue.startRandom(bands),second=queue.startRandom(bands),third=queue.startRandom(bands)
 assert.notEqual(first.videoId,second.videoId);assert.notEqual(second.videoId,third.videoId)
 assert.notEqual(first.id,third.id);assert.equal(state.pending[0].id,pending)
 state.failed=bands.map(band=>band.youtubeVideoId)
 assert.ok(queue.startRandom(bands));assert.deepEqual(state.failed,[])
 const single=queue.startRandom([bands[0]]),again=queue.startRandom([bands[0]])
 assert.equal(single.videoId,again.videoId);assert.notEqual(single.id,again.id)
})
