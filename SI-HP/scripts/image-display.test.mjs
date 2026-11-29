import test from 'node:test'
import assert from 'node:assert/strict'
import { imageDisplayUrl } from '../src/image-display.mjs'
import widths from '../src/config/image-sizes.json' with { type: 'json' }

test('only discovery thumbnails and detail artist photos are resized; icons, logos and previews keep alpha-safe source URLs', () => {
  const source = { source: 'https://drive.google.com/file/d/public_123/view', url: 'https://drive.google.com/thumbnail?id=public_123&sz=w1600' }
  const original = {...source}
  for (const purpose of ['list','icon','card','logo','preview','photo']) {
    const url = new URL(imageDisplayUrl(source.url,purpose))
    assert.equal(url.searchParams.get('id'),'public_123')
    assert.equal(url.searchParams.get('sz'),`w${['card','photo'].includes(purpose) ? widths[purpose] : 1600}`)
    if (!['card','photo'].includes(purpose)) assert.equal(url.href,source.url)
  }
  assert.deepEqual(widths.driveThumbnailResizePurposes,['card','photo'])
  assert.equal(widths.list,128);assert.equal(widths.icon,256);assert.equal(widths.card,640)
  assert.deepEqual(source,original)
  assert.equal(new URL(imageDisplayUrl(source.url)).searchParams.get('sz'),'w1600')
  assert.equal(new URL(imageDisplayUrl(source.url,'toString')).searchParams.get('sz'),'w1600')
})
test('external, signed, uploaded-preview and invalid URLs are not rewritten', () => {
  for (const value of [
    'https://example.com/image.png?token=secret',
    'https://media.discordapp.net/attachments/1/2/image.png?ex=abc&hm=signed',
    'https://drive.google.com/thumbnail?id=public_123&sz=w1600&signature=signed',
    'https://drive.google.com.evil.example/thumbnail?id=abc',
    'https://user:password@drive.google.com/thumbnail?id=abc',
    'https://drive.google.com/thumbnail?id=invalid%2Fid',
    'data:image/png;base64,AAAA','blob:https://example.com/id','invalid',''
  ]) assert.equal(imageDisplayUrl(value,'list'),value)
  assert.equal(imageDisplayUrl(undefined,'list'),'')
})
