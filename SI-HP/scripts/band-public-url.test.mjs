import test from 'node:test'
import assert from 'node:assert/strict'
import { bandPublicPath, bandPublicUrl } from '../src/band-public-url.mjs'
import { bandXShareUrl } from '../src/band-public-url.mjs'

test('X sharing preserves band name, newline and hashtag without treating the name as URL parameters',()=>{
  const url=new URL(bandXShareUrl('band-1','バンド & #名前'))
  assert.equal(url.origin,'https://twitter.com')
  assert.equal(url.pathname,'/intent/tweet')
  assert.equal(url.searchParams.get('text'),'バンド & #名前\n#VRC_BAND_DB')
  assert.equal(url.searchParams.get('url'),'https://serieindustry.com/VRCBandDB/share/band-1/')
})

test('shared band links use the same fragment-free path as generated OGP pages',()=>{
  assert.equal(bandPublicPath('band-1'),'/VRCBandDB/bands/band-1/')
  assert.equal(bandPublicUrl('band-1'),'https://serieindustry.com/VRCBandDB/bands/band-1/')
  assert.equal(bandPublicUrl('band-1','http://127.0.0.1:5174'),'http://127.0.0.1:5174/VRCBandDB/bands/band-1/')
  assert.equal(bandPublicPath('band/#?'),'/VRCBandDB/bands/band%2F%23%3F/')
})
