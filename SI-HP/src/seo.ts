import settings from './config/seo.json' with { type:'json' }
import { siteStructuredData, bandStructuredData, directoryStructuredData, serializeStructuredData, type SchemaBand } from './structured-data.mjs'
import { bandPublicPath } from './band-public-url.mjs'
import { t } from './i18n/ui-text.mjs'
const config = { ...settings, bandName: t('brand.name') }
type PageMetadata = {title:string;description:string;path?:string;image?:string;noindex?:boolean}
function meta(attribute: 'name'|'property', key: string, content: string) {
  let element = document.head.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`)
  if (!element) { element=document.createElement('meta'); element.setAttribute(attribute,key); document.head.append(element) }
  element.content=content
}
function structuredData(value:Record<string,unknown>|null) {
  let element=document.getElementById('site-structured-data') as HTMLScriptElement|null
  if(!value){element?.remove();return}
  if(!element){element=document.createElement('script');element.id='site-structured-data';element.type='application/ld+json';document.head.append(element)}
  element.textContent=serializeStructuredData(value)
}
export function applyPageMetadata(page: PageMetadata) {
  structuredData(page.path==='/'?siteStructuredData():null)
  document.title=page.title
  meta('name','description',page.description)
  meta('name','robots',page.noindex || import.meta.env.MODE==='test' ? 'noindex,nofollow' : 'index,follow,max-image-preview:large')
  const image=page.image||config.origin+config.siteImage
  for (const [key,value] of Object.entries({title:page.title,description:page.description,type:'website',site_name:config.siteName,locale:'ja_JP',image})) meta('property','og:'+key,value)
  meta('name','twitter:card','summary_large_image')
  meta('name','twitter:image',image)
  let canonical=document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
  if (page.path) {
    if (!canonical) { canonical=document.createElement('link'); canonical.rel='canonical'; document.head.append(canonical) }
    canonical.href=config.origin+page.path
    meta('property','og:url',canonical.href)
  } else { canonical?.remove(); document.head.querySelector('meta[property="og:url"]')?.remove() }
}
export function applyBandMetadata(band?: SchemaBand|null) {
  applyPageMetadata({title:band?`${band.name}｜${config.bandName}`:config.bandName,description:band?(band.comment?.trim().replace(/\s+/g,' ').slice(0,150)||`${band.name}のバンド・アーティスト情報。`)+`｜${config.bandName}`:config.bandDescription,path:band?bandPublicPath(band.id):'/VRCBandDB/',image:band?.photo?.url})
  structuredData(band?bandStructuredData(band,{includeBreadcrumbs:false}):directoryStructuredData([],{includeList:false,includeBreadcrumbs:false}))
}
export { config as seoConfig }
