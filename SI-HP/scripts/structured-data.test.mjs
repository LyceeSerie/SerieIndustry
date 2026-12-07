import test from 'node:test'
import assert from 'node:assert/strict'
import {siteStructuredData,directoryStructuredData,bandStructuredData,identityLinks,serializeStructuredData,pageBreadcrumbs} from '../src/structured-data.mjs'
import {createSeoPages} from './seo-pages.mjs'

const band={id:'band-1',name:'テストバンド',types:['バンド'],comment:'公開コメント',genres:['ロック'],subgenres:['ポストロック'],reading:'てすと',englishName:'Test',photo:{url:'https://example.com/photo.png'},logo:{url:'https://example.com/not-visible.png'},updatedAt:'2026-12-01T12:00:00Z',links:[{label:'X',url:'https://x.com/test_band'},{label:'動画',url:'https://youtu.be/M7lc1UVf-VE'}],ownerUserIds:['PRIVATE_SENTINEL'],email:'PRIVATE_EMAIL_SENTINEL'}
test('website, collection, artist and breadcrumbs are distinct linked entities with canonical URLs',()=>{
 const site=siteStructuredData(),directory=directoryStructuredData([band]),schema=bandStructuredData(band)
 assert.equal(site['@type'],'WebSite');assert.equal(site.url,'https://serieindustry.com/')
 const [page,list,breadcrumb]=directory['@graph']
 assert.equal(page.isPartOf['@id'],site['@id']);assert.equal(page.mainEntity['@id'],list['@id'])
 assert.equal(list.numberOfItems,list.itemListElement.length)
 assert.equal(list.itemListElement[0].item['@id'],schema['@graph'][1]['@id'])
 for(const crumb of [breadcrumb,schema['@graph'][2]]){
  assert.equal(crumb['@type'],'BreadcrumbList');assert.ok(crumb.itemListElement.length>=2)
  crumb.itemListElement.forEach((item,index)=>{assert.equal(item.position,index+1);assert.ok(item.name);assert.ok(item.item.startsWith('https://'))})
 }
 const [profile,artist]=schema['@graph']
 assert.equal(profile.mainEntity['@id'],artist['@id']);assert.equal(artist.mainEntityOfPage['@id'],profile['@id'])
 assert.deepEqual(artist.genre,['ロック','ポストロック'])
 assert.equal(artist.image,band.photo.url)
 assert.deepEqual(artist.sameAs,['https://x.com/test_band'])
 assert.doesNotMatch(JSON.stringify(schema),/PRIVATE_|not-visible.png|youtu.be|aggregateRating|ProfilePage/)
})
test('activity type is not guessed and invisible or unsafe images are not described',()=>{
 for(const [types,type] of [[['ユニット'],'MusicGroup'],[['歌'],'Person'],[[],'Thing'],[['不明'],'Thing']]){
  const [page,artist]=bandStructuredData({...band,types,photo:null})['@graph']
  assert.equal(artist['@type'],type);assert.equal(artist.image,undefined);assert.equal(page.primaryImageOfPage,undefined)
  if(type!=='MusicGroup')assert.equal(artist.genre,undefined)
 }
 assert.equal(bandStructuredData({...band,photo:{url:'javascript:alert(1)'}})['@graph'][1].image,undefined)
 const ui=bandStructuredData(band,{includeBreadcrumbs:false})
 assert.equal(ui['@graph'].length,2);assert.equal(ui['@graph'][0].breadcrumb,undefined)
 const landing=directoryStructuredData([],{includeList:false,includeBreadcrumbs:false})
 assert.equal(landing['@graph'].length,1);assert.equal(landing['@graph'][0].mainEntity,undefined)
})
test('sameAs includes identity profiles, not videos, posts, invitations or arbitrary outbound links',()=>{
 const urls=['https://youtube.com/@band','https://youtube.com/channel/UC123','https://bsky.app/profile/test.bsky.social']
 assert.deepEqual(identityLinks(urls.map(url=>({label:'SNS',url}))),urls)
 for(const url of ['https://youtube.com/watch?v=123','https://youtube.com/shorts/123','https://x.com/test/status/123','https://discord.gg/123','https://example.com/post','https://user:pass@example.com/','javascript:alert(1)'])assert.deepEqual(identityLinks([{label:'リンク',url}]),[])
 assert.deepEqual(identityLinks([{label:'公式サイト',url:'https://example.com/band'}]),['https://example.com/band'])
})
test('structured breadcrumbs appear in visible HTML and JSON-LD cannot close the script tag',()=>{
 const pages=createSeoPages({environment:'production',bands:[band]})
 for(const [path,items] of [['VRCBandDB/index.html',pageBreadcrumbs()],[`VRCBandDB/bands/${band.id}/index.html`,pageBreadcrumbs(band)]]){
  const html=pages.get(path)
  assert.match(html,/<nav aria-label="パンくず">/)
  items.forEach(item=>assert.ok(html.includes(`href="${item.url}"`)))
 }
 const serialized=serializeStructuredData({name:'</script><script>alert(1)</script>\u2028'})
 assert.doesNotMatch(serialized,/<script|<\/script/)
 assert.equal(JSON.parse(serialized).name,'</script><script>alert(1)</script>\u2028')
})
