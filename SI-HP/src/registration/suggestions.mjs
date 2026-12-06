import editor from '../../../automation/discord/shared/band-editor.mjs'

const unique = values => [...new Set(values.map(value=>value.trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'ja'))
export function registrationSuggestions(bands) {
  const choices=Object.fromEntries(['サブジャンル','属性'].map(key=>[key,unique(bands.flatMap(band=>editor.tagItems(band[key]||'',key)))]))
  const parts=[]
  for(const band of bands){
    parts.push(...editor.tagItems(band['募集パート']||'','募集パート'))
    try{parts.push(...editor.memberRows(band['バンドメンバー']||'').map(member=>member.part))}catch{/* Ignore malformed legacy member rows for suggestions only. */}
  }
  return {choices,parts:unique(parts)}
}
const searchKey=value=>value.normalize('NFKC').toLocaleLowerCase('ja').replace(/[ァ-ヶ]/g,char=>String.fromCharCode(char.charCodeAt(0)-0x60))
export function filterSuggestions(options,input){
  const key=searchKey(input.trim())
  return options.filter(option=>!key||searchKey(option).includes(key))
}
