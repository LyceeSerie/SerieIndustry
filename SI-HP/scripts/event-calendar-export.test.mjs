import test from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'vite'
import { fileURLToPath } from 'node:url'
const result=await build({configFile:false,logLevel:'silent',build:{write:false,minify:false,lib:{entry:fileURLToPath(new URL('../src/event-calendar-export.ts',import.meta.url)),formats:['es']}}})
const chunk=(Array.isArray(result)?result[0]:result).output.find(item=>item.type==='chunk')
const {calendarIcs,googleCalendarUrl}=await import('data:text/javascript;base64,'+Buffer.from(chunk.code).toString('base64'))
const event={id:'event-1',title:'日本語ライブ'.repeat(20)+',;\\\nEND:VEVENT',subtitle:'1行目\n2行目'.replaceAll('\\n','\n'),place:'VRChat',venueName:'会場, A; B',venueUrl:'https://example.com/world',startsAt:'2026-11-28T23:30:00+09:00',endsAt:'2026-11-29T01:00:00+09:00',participants:[{name:'バンドA'}],updatedAt:'2026-11-20T00:00:00Z'}
const page='https://serieindustry.com/#/VRCBandDB/events/event-1'
test('Google calendar uses UTC times across midnight, escapes URL parameters and includes public details',()=>{
 const url=new URL(googleCalendarUrl(event,page))
 assert.equal(url.origin,'https://calendar.google.com')
 assert.equal(url.searchParams.get('dates'),'20261128T143000Z/20261128T160000Z')
 assert.equal(url.searchParams.get('text'),event.title)
 assert.equal(url.searchParams.get('stz'),'Asia/Tokyo')
 for(const value of [event.subtitle,event.venueUrl,'バンドA',page])assert.ok(url.searchParams.get('details').includes(value))
})
test('ICS escapes text, folds UTF-8 safely, uses stable identity and never injects properties',()=>{
 const ics=calendarIcs(event,page),unfolded=ics.replace(/\r\n /g,'')
 assert.ok(ics.endsWith('\r\n'))
 for(const line of ics.split('\r\n'))assert.ok(Buffer.byteLength(line,'utf8')<=75)
 assert.match(unfolded,/UID:event-1@serieindustry.com/)
 assert.match(unfolded,/DTSTART:20261128T143000Z/)
 assert.match(unfolded,/DTEND:20261128T160000Z/)
 assert.ok(unfolded.includes('LOCATION:会場\\, A\\; B'))
 assert.equal(unfolded.split('\r\n').filter(line=>line==='END:VEVENT').length,1)
 assert.ok(!ics.includes('\uFFFD'))
 assert.match(calendarIcs({...event,updatedAt:''},page,'2026-11-28T00:00:00Z'),/DTSTAMP:20261128T000000Z/)
})
