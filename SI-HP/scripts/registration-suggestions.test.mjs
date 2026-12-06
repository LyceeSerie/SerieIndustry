import test from 'node:test'
import assert from 'node:assert/strict'
import {registrationSuggestions,filterSuggestions} from '../src/registration/suggestions.mjs'

test('all saved tags and member parts become unique suggestions without mixing fields',()=>{
 const result=registrationSuggestions([
  {'サブジャンル':'シューゲイザー, ポストロック','属性':'VTuber / インスト','募集パート':'ドラム','バンドメンバー':'ギター | 名前 | @account'},
  {'サブジャンル':'ポストロック、アンビエント','属性':'インスト','バンドメンバー':'ドラム | 別の名前'},
 ])
 assert.deepEqual(new Set(result.choices['サブジャンル']),new Set(['シューゲイザー','ポストロック','アンビエント']))
 assert.deepEqual(new Set(result.choices['属性']),new Set(['VTuber','インスト']))
 assert.deepEqual(new Set(result.parts),new Set(['ギター','ドラム']))
 assert.deepEqual(filterSuggestions(result.parts,''),result.parts)
 assert.deepEqual(filterSuggestions(result.parts,'ド'),['ドラム'])
 assert.deepEqual(filterSuggestions(result.parts,'ど'),['ドラム'])
 assert.deepEqual(filterSuggestions(result.parts,'ﾄﾞ'),['ドラム'])
 assert.deepEqual(filterSuggestions(['DJ','ギター'],'ｄｊ'),['DJ'])
 assert.deepEqual(filterSuggestions(result.parts,'見つからない'),[])
})
