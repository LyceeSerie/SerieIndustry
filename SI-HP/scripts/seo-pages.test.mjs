import test from 'node:test'
import assert from 'node:assert/strict'
import {createSeoPages,seoPages} from './seo-pages.mjs'
const id='c75abe62-62ec-437b-840a-1ac75e3d9c5f'
const band={id,name:'テスト & バンド',reading:'てすと',englishName:'Test Band',types:['バンド'],styles:['オリジナル'],platforms:['VRChat'],genres:['ロック'],subgenres:['ポストロック'],attributes:['インスト'],recruitingParts:['ベース'],activityLabel:'活動中',activeTime:'夜',comment:'一行目\n二行目',members:[{part:'Gt',name:'メンバー'}],links:[{label:'X',url:'https://x.com/example_band'}],photo:{url:'https://example.com/photo.png'},updatedAt:'2026-11-28T00:00:00Z',registrationSource:'admin',email:'PRIVATE_EMAIL_SENTINEL',ownerUserIds:['PRIVATE_DISCORD_ID_SENTINEL'],snapshot:{secret:'PRIVATE_SNAPSHOT_SENTINEL'}}
const source={environment:'production',updatedAt:'2026-11-29T00:00:00Z',bands:[band]}
function schemas(html){return [...html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map(match=>JSON.parse(match[1]))}

test('share entries expose artwork before JavaScript redirects readers to the interactive band page',()=>{
 const pages=createSeoPages(source),html=pages.get(`VRCBandDB/share/${id}/index.html`)
 assert.match(html,/<meta property="og:image" content="https:\/\/example.com\/photo.png">/)
 assert.match(html,/noindex,follow/)
 assert.ok(html.includes(`location.replace("/#/VRCBandDB?band=${id}")`))
 assert.ok(html.includes(`href="/#/VRCBandDB?band=${id}"`))
 assert.doesNotMatch(pages.get(`VRCBandDB/bands/${id}/index.html`),/location.replace/)
 assert.doesNotMatch(pages.get('sitemap.xml'),/\/share\//)
 assert.match(createSeoPages({...source,bands:[{...band,photo:null,logo:null,icon:null}]}).get(`VRCBandDB/share/${id}/index.html`),/og:image" content="https:\/\/serieindustry.com\/VBDLogo.png/)
})
test('build generates readable directory and band pages using stable crawlable URLs and approved public fields',()=>{
 const pages=createSeoPages(source),html=pages.get(`VRCBandDB/bands/${id}/index.html`),directory=pages.get('VRCBandDB/index.html')
 for(const value of ['テスト &amp; バンド','てすと','Test Band','ポストロック','ベース','メンバー','最終更新','運営掲載'])assert.ok(html.includes(value),value)
 assert.match(html,/<h1>テスト &amp; バンド<\/h1>/)
 assert.ok(directory.includes(`/VRCBandDB/bands/${id}/`))
 assert.match(directory,/<meta property="og:image" content="https:\/\/serieindustry.com\/social-card.png">/)
 assert.match(directory,/<meta name="twitter:image" content="https:\/\/serieindustry.com\/social-card.png">/)
 assert.ok(html.includes(`/#/VRCBandDB?band=${id}`))
 assert.match(html,/name="description"/);assert.match(html,/property="og:image"/)
 const graph=schemas(html)[0]['@graph']
 assert.equal(graph[1]['@type'],'MusicGroup');assert.equal(graph[0].dateModified,band.updatedAt.replace('Z','.000Z'))
 for(const body of pages.values())assert.doesNotMatch(body,/PRIVATE_.*?_SENTINEL/)
 const sitemap=pages.get('sitemap.xml')
 assert.ok(sitemap.includes(`https://serieindustry.com/VRCBandDB/bands/${id}/`))
 assert.doesNotMatch(sitemap,/#|register|lastmod>2026-11-29/)
 assert.ok(pages.get('robots.txt').includes('Sitemap: https://serieindustry.com/sitemap.xml'))
})
test('HTML, JSON-LD and outbound URLs are escaped and cannot inject executable markup',()=>{
 const pages=createSeoPages({...source,bands:[{...band,name:'</script><img src=x onerror=alert(1)>',comment:'</script><script>alert(1)</script>',links:[{label:'bad',url:'javascript:alert(1)'}],photo:{url:'javascript:alert(1)'},types:['歌']}]})
 const html=pages.get(`VRCBandDB/bands/${id}/index.html`)
 assert.doesNotMatch(html,/<img src=x|<script>alert|href="javascript:|src="javascript:/)
 assert.equal(schemas(html)[0]['@graph'][1]['@type'],'Person')
 assert.ok(html.includes('&lt;script&gt;'))
})
test('test data stays noindex with no sitemap entries; production refuses a test dataset and invalid/duplicate IDs',()=>{
 assert.throws(()=>createSeoPages({...source,environment:'test'}),/本番公開JSON/)
 assert.throws(()=>createSeoPages({...source,bands:[{...band,id:'../escape'}]}),/不正/)
 assert.throws(()=>createSeoPages({...source,bands:[band,band]}),/不正/)
 const pages=createSeoPages({...source,environment:'test'},{test:true})
 assert.match(pages.get('VRCBandDB/index.html'),/noindex,nofollow/)
 assert.doesNotMatch(pages.get('sitemap.xml'),/<url>/)
 assert.match(pages.get('robots.txt'),/Disallow: \//)
})
test('base HTML has Japanese metadata and root canonical; test builds never advertise indexability',()=>{
 const template='<html lang="en"><head></head><body></body></html>'
 const html=seoPages().transformIndexHtml(template)
 assert.match(html,/<html lang="ja">/)
 assert.match(html,/rel="canonical" href="https:\/\/serieindustry.com\/"/)
 assert.equal(schemas(html)[0]['@type'],'WebSite')
 assert.match(seoPages({test:true}).transformIndexHtml(template),/noindex,nofollow/)
})
