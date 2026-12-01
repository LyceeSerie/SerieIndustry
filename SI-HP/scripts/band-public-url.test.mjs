import test from 'node:test'
import assert from 'node:assert/strict'
import { bandPublicPath, bandPublicUrl } from '../src/band-public-url.mjs'

test('shared band links use the same fragment-free path as generated OGP pages',()=>{
  assert.equal(bandPublicPath('band-1'),'/VRCBandDB/bands/band-1/')
  assert.equal(bandPublicUrl('band-1'),'https://serieindustry.com/VRCBandDB/bands/band-1/')
  assert.equal(bandPublicUrl('band-1','http://127.0.0.1:5174'),'http://127.0.0.1:5174/VRCBandDB/bands/band-1/')
  assert.equal(bandPublicPath('band/#?'),'/VRCBandDB/bands/band%2F%23%3F/')
})
