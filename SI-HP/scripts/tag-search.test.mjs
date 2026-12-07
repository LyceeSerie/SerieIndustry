import test from 'node:test'
import assert from 'node:assert/strict'
import {tagSearchFilters,matchesBand,getSubgenreOptions} from '../src/band-filter.mjs'

const band={name:'テスト',reading:'てすと',englishName:'Test',activityStatus:'hiatus',types:['バンド'],styles:['オリジナル'],platforms:['VRChat'],genres:['ロック'],subgenres:['ポストロック'],attributes:['VTuber'],recruitingParts:['ドラム']}
test('each profile tag targets its own filter and matches the originating band when starting from an empty search',()=>{
 for(const [field,value,property] of [['genre','ロック','genre'],['sub','ポストロック','sub'],['type','バンド','type'],['style','オリジナル','style'],['status','hiatus','status'],['platform','VRChat','platforms'],['attribute','VTuber','attributes'],['recruitingPart','ドラム','recruitingParts']]){
  const filters=tagSearchFilters(field,value)
  assert.equal(matchesBand(band,filters),true,field)
  assert.deepEqual(filters[property],['platforms','attributes','recruitingParts'].includes(property)?[value]:value)
  assert.equal(filters.query,'');assert.equal(filters.genreMode,'AND')
 }
 const sub=tagSearchFilters('sub','ポストロック')
 assert.equal(sub.genre,'')
 assert.ok(getSubgenreOptions([band],sub.genre,sub.genreMode).includes(sub.sub))
 assert.equal(matchesBand({...band,attributes:['インスト']},tagSearchFilters('attribute','VTuber')),false)
 assert.equal(matchesBand({...band,activityStatus:'active'},tagSearchFilters('status','hiatus')),false)
 assert.throws(()=>tagSearchFilters('invalid','値'),/Unknown/)
})


test('tag searches preserve other conditions, accumulate multi-select fields and replace single-select fields',()=>{
 const original={query:'バンド',genre:'ロック',sub:'ポストロック',genreMode:'OR',status:'active',platforms:['VRChat'],attributes:['VTuber'],recruitingParts:['ベース']}
 const attributes=tagSearchFilters('attribute','VSinger',original)
 assert.deepEqual(attributes.attributes,['VTuber','VSinger'])
 assert.equal(attributes.query,'バンド');assert.equal(attributes.genreMode,'OR');assert.equal(attributes.genre,'ロック')
 assert.deepEqual(tagSearchFilters('attribute','VTuber',original).attributes,[])
 assert.deepEqual(tagSearchFilters('platform','Cluster',original).platforms,['VRChat','Cluster'])
 assert.deepEqual(tagSearchFilters('recruitingPart','ドラム',original).recruitingParts,['ドラム'])
 assert.equal(tagSearchFilters('genre','メタル',original).genre,'メタル')
 assert.equal(tagSearchFilters('status','hiatus',original).status,'hiatus')
 assert.deepEqual(original.attributes,['VTuber']);assert.deepEqual(original.platforms,['VRChat'])
})


test('clicking an active tag toggles only that condition off and preserves every other field',()=>{
 for(const [field,value] of [['genre','ロック'],['sub','ポストロック'],['type','バンド'],['style','オリジナル'],['status','hiatus'],['platform','VRChat'],['attribute','VTuber'],['recruitingPart','ドラム']]){
  const original={...tagSearchFilters('attribute','インスト'),query:'テスト',genreMode:'OR'}
  const added=tagSearchFilters(field,value,original)
  const removed=tagSearchFilters(field,value,added)
  assert.deepEqual(removed,original,field)
 }
})
