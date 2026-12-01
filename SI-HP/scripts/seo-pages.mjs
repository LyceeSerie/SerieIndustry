import { readFile } from 'node:fs/promises'
import { bandPublicPath as bandPath, bandSharePath } from '../src/band-public-url.mjs'
const settings = JSON.parse(await readFile(new URL('../src/config/seo.json', import.meta.url), 'utf8'))
const messages = JSON.parse(await readFile(new URL('../src/i18n/locales/ja.json', import.meta.url), 'utf8'))
const config = { ...settings, bandName: messages.brand.name }
const theme = await readFile(new URL('../src/styles/vrc-band-db-theme.css', import.meta.url), 'utf8')
export const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const safeUrl = value => { try { const u=new URL(value); return ['http:','https:'].includes(u.protocol)&&!u.username&&!u.password?u.href:'' } catch {return ''} }
const strings = values => Array.isArray(values) ? values.filter(value=>typeof value==='string'&&value.trim()) : []
const date = value => Number.isFinite(Date.parse(value)) ? new Date(value).toISOString() : ''
const json = value => JSON.stringify(value).replace(/</g, String.fromCharCode(92)+'u003c').replace(/\u2028/g, String.fromCharCode(92)+'u2028').replace(/\u2029/g, String.fromCharCode(92)+'u2029')
const css = `body{margin:0;background:var(--db-background);color:var(--db-text);font:16px/1.8 system-ui,sans-serif}header,main,footer{max-width:900px;margin:auto;padding:24px}header{border-bottom:1px solid var(--db-border-divider)}a{color:var(--db-link)}h1{line-height:1.3}img{max-width:100%;height:auto}ul{padding-left:24px}.button{display:inline-block;padding:10px 16px;border:1px solid var(--db-border-control);border-radius:var(--db-radius-control);margin:6px 8px 6px 0;text-decoration:none}.comment{white-space:pre-wrap;overflow-wrap:anywhere}dt{font-weight:bold}dd{margin:0 0 16px}.muted{font-size:14px}li{margin:12px 0}`
const bandDescription = band => (String(band.comment||'').trim().replace(/\s+/g,' ').slice(0,150)||`${band.name}のバンド・アーティスト情報。`)+`｜${config.bandName}`
function sharePage(band) {
 const target=`/#/VRCBandDB?band=${encodeURIComponent(band.id)}`
 const title=escapeHtml(`${band.name}｜${config.bandName}`),description=escapeHtml(bandDescription(band))
 const cover=escapeHtml([band.photo,band.logo,band.icon].map(image=>safeUrl(image?.url)).find(Boolean)||config.origin+config.socialImage)
 // Preview bots read the static metadata; browsers replace this entry with the interactive band page.
 return `<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title><meta name="robots" content="noindex,follow"><link rel="canonical" href="${config.origin+bandPath(band.id)}"><meta property="og:type" content="website"><meta property="og:title" content="${title}"><meta property="og:description" content="${description}"><meta property="og:url" content="${config.origin+bandSharePath(band.id)}"><meta property="og:image" content="${cover}"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="${cover}"><script>location.replace(${json(target)})</script></head><body><p><a href="${escapeHtml(target)}">${title}を開く</a></p></body></html>`
}
function page({title, description, path, body, schema, image, test}) {
 const url=config.origin+path, cover=safeUrl(image)||config.origin+config.socialImage
 return `<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(title)}</title><meta name="description" content="${escapeHtml(description)}"><meta name="robots" content="${test?'noindex,nofollow':'index,follow,max-image-preview:large'}"><link rel="canonical" href="${escapeHtml(url)}"><link rel="icon" type="image/png" href="${config.socialImage}"><meta property="og:type" content="website"><meta property="og:site_name" content="${config.bandName}"><meta property="og:title" content="${escapeHtml(title)}"><meta property="og:description" content="${escapeHtml(description)}"><meta property="og:url" content="${escapeHtml(url)}"><meta property="og:image" content="${escapeHtml(cover)}"><meta property="og:locale" content="ja_JP"><meta name="twitter:card" content="summary_large_image"><style>${theme}\n${css}</style><script type="application/ld+json">${json(schema)}</script></head><body class="band-db"><header><a href="/VRCBandDB/">${config.bandName}</a>　<a href="/#/VRCBandDB">検索画面</a></header><main class="selectable-copy">${test?'<p>ローカル確認用・架空データ</p>':''}${body}</main><footer><a href="/#/VRCBandDB">検索画面へ</a> · <a href="/#/privacy">プライバシー・外部送信について</a><p>掲載内容の修正・削除については検索画面の「運営情報」からご連絡ください。</p></footer></body></html>`
}
function bandPage(band,test) {
 const path=bandPath(band.id), url=config.origin+path
 const description=bandDescription(band)
 const links=(band.links||[]).map(link=>({label:String(link.label||'外部リンク'),url:safeUrl(link.url)})).filter(link=>link.url)
 const images=[band.photo,band.logo,band.icon].map(image=>safeUrl(image?.url)).filter(Boolean)
 const fields=[['よみがな',band.reading],['英語表記',band.englishName],['活動形態',strings(band.types).join('・')],['演奏区分',strings(band.styles).join('・')],['活動状態',band.activityLabel||band.activityStatus],['活動プラットフォーム',strings(band.platforms).join('・')],['活動時間帯',band.activeTime],['ジャンル',[...strings(band.genres),...strings(band.subgenres)].join('・')],['属性',strings(band.attributes).join('・')],['募集メンバー',strings(band.recruitingParts).join('・')]].filter(([,value])=>value)
 const updated=date(band.updatedAt)
 const body=`<h1>${escapeHtml(band.name)}</h1>${band.registrationSource==='admin'?'<p>運営掲載：公開情報をもとに運営が登録した情報です。</p>':''}${updated?`<p class="muted">最終更新：<time datetime="${updated}">${updated.slice(0,10)}</time></p>`:''}<a class="button" href="/#/VRCBandDB?band=${encodeURIComponent(band.id)}">検索画面でこのバンドを開く</a>${safeUrl(band.photo?.url)?`<p><img src="${escapeHtml(safeUrl(band.photo.url))}" alt="${escapeHtml(band.name)}のアー写" loading="lazy" referrerpolicy="no-referrer"></p>`:''}${band.comment?`<section><h2>紹介</h2><p class="comment">${escapeHtml(band.comment)}</p></section>`:''}<dl>${fields.map(([key,value])=>`<dt>${escapeHtml(key)}</dt><dd>${escapeHtml(value)}</dd>`).join('')}</dl>${band.members?.length?`<section><h2>バンドメンバー</h2><ul>${band.members.map(member=>`<li>${escapeHtml(member.part)} ${escapeHtml(member.name)}</li>`).join('')}</ul></section>`:''}${links.length?`<section><h2>公開リンク</h2><ul>${links.map(link=>`<li><a href="${escapeHtml(link.url)}" rel="noopener noreferrer">${escapeHtml(link.label)}</a></li>`).join('')}</ul></section>`:''}`
 const entity={'@type':strings(band.types).some(type=>['バンド','ユニット'].includes(type))?'MusicGroup':'Person','@id':url+'#artist',name:band.name,url,description,...(images.length?{image:images}:{}),sameAs:links.map(link=>link.url),...(band.reading||band.englishName?{alternateName:[band.reading,band.englishName].filter(Boolean)}:{})}
 const schema={'@context':'https://schema.org','@graph':[{'@type':'WebPage','@id':url,name:band.name,url,description,inLanguage:'ja',mainEntity:{'@id':url+'#artist'},...(updated?{dateModified:updated}:{})},entity]}
 return page({title:`${band.name}｜${config.bandName}`,description,path,body,schema,image:images[0],test})
}
export function createSeoPages(data,{test=false}={}) {
 if(!data||!Array.isArray(data.bands)||(!test&&data.environment!=='production'))throw Error('SEO生成には承認済みの本番公開JSONが必要です。')
 const ids=new Set()
 for(const band of data.bands){if(typeof band.id!=='string'||!/^[-a-zA-Z0-9]+$/.test(band.id)||ids.has(band.id)||typeof band.name!=='string'||!band.name.trim())throw Error('SEO用バンドID・活動名が不正です。');ids.add(band.id)}
 const bands=data.bands, pages=new Map()
 const directoryBody=`<h1>${config.bandName}</h1><p>${config.bandDescription}</p><a class="button" href="/#/VRCBandDB">バンドを検索する</a><p>バンド名、ジャンル、活動形態、活動プラットフォーム、属性、募集パートなどを条件に検索できます。ライブ予定はイベントカレンダーから確認できます。</p><a href="/#/VRCBandDB/events">イベントカレンダー</a><h2>掲載バンド・アーティスト（${bands.length}件）</h2><ul>${bands.map(band=>`<li><a href="${bandPath(band.id)}">${escapeHtml(band.name)}</a>${strings(band.genres).length?' — '+escapeHtml(strings(band.genres).join('・')):''}</li>`).join('')}</ul>`
 pages.set('VRCBandDB/index.html',page({title:config.bandName,description:config.bandDescription,path:'/VRCBandDB/',body:directoryBody,test,schema:{'@context':'https://schema.org','@type':'CollectionPage',name:config.bandName,url:config.origin+'/VRCBandDB/',description:config.bandDescription,mainEntity:{'@type':'ItemList',numberOfItems:bands.length,itemListElement:bands.map((band,index)=>({'@type':'ListItem',position:index+1,name:band.name,url:config.origin+bandPath(band.id)}))}}}))
 for(const band of bands){
  pages.set(bandPath(band.id).slice(1)+'index.html',bandPage(band,test))
  pages.set(bandSharePath(band.id).slice(1)+'index.html',sharePage(band))
 }
 const locations=[{path:'/'},{path:'/VRCBandDB/'},...bands.map(band=>({path:bandPath(band.id),updated:date(band.updatedAt)})),{path:'/vpm/'}]
 pages.set('sitemap.xml',`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${(test?[]:locations).map(item=>`<url><loc>${escapeHtml(config.origin+item.path)}</loc>${item.updated?`<lastmod>${item.updated}</lastmod>`:''}</url>`).join('')}</urlset>`)
 pages.set('robots.txt',test?'User-agent: *\nDisallow: /\n':`User-agent: *\nAllow: /\nDisallow: /VRCBandDB/register\nSitemap: ${config.origin}/sitemap.xml\n`)
 return pages
}
export function seoPages({test=false}={}) {
 return {name:'public-seo-pages',async generateBundle(){
   const data=JSON.parse(await readFile(new URL(test?'../test-public/data/vrc-bands.json':'../public/data/vrc-bands.json',import.meta.url),'utf8'))
   for(const [fileName,source] of createSeoPages(data,{test}))this.emitFile({type:'asset',fileName,source})
   this.emitFile({type:'asset',fileName:config.socialImage.slice(1),source:await readFile(new URL('../src/assets/VBDLogo.png',import.meta.url))})
 },transformIndexHtml(html){
   const title=config.siteName,description=config.siteDescription
   return html.replace('<html lang="en">','<html lang="ja">').replace('</head>',`<meta name="description" content="${escapeHtml(description)}"><meta name="robots" content="${test?'noindex,nofollow':'index,follow'}"><link rel="canonical" href="${config.origin}/"><meta property="og:title" content="${title}"><meta property="og:description" content="${escapeHtml(description)}"><meta property="og:url" content="${config.origin}/"><meta property="og:image" content="${config.origin}${config.siteImage}"><meta property="og:type" content="website"><meta property="og:locale" content="ja_JP"><meta name="twitter:card" content="summary_large_image"><script type="application/ld+json">${json({'@context':'https://schema.org','@type':'WebSite',name:config.siteName,url:config.origin+'/',inLanguage:'ja',description})}</script></head>`)
 }}
}
