import type { LiveEvent } from './band-events.mjs'
const utc = (value: string) => new Date(value).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z')
const text = (value: string) => value.replace(/\\/g, '\\\\').replace(/\r\n|\r|\n/g, '\\n').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/g, '')
function description(event: LiveEvent, pageUrl: string) {
  return [event.subtitle, `形態：${event.place}`, event.venueUrl, event.participants.length ? `参加バンド：${event.participants.map(band => band.name).join('、')}` : '', pageUrl].filter(Boolean).join('\n\n')
}
export function googleCalendarUrl(event: LiveEvent, pageUrl: string) {
  const url = new URL('https://calendar.google.com/calendar/r/eventedit')
  url.search = new URLSearchParams({action:'TEMPLATE',text:event.title,dates:`${utc(event.startsAt)}/${utc(event.endsAt)}`,stz:'Asia/Tokyo',etz:'Asia/Tokyo',details:description(event,pageUrl),location:event.venueName || event.place}).toString()
  return url.href
}
// RFC 5545 folds content lines at 75 octets, preserving UTF-8 code points.
function fold(line: string) {
  const encoder = new TextEncoder()
  let output = '', bytes = 0
  for (const char of line) {
    const size = encoder.encode(char).length
    if (bytes + size > 75) { output += '\r\n '; bytes = 1 }
    output += char; bytes += size
  }
  return output
}
export function calendarIcs(event: LiveEvent, pageUrl: string, generatedAt = new Date().toISOString()) {
  const stamp = Number.isFinite(Date.parse(event.updatedAt)) ? event.updatedAt : generatedAt
  return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//SerieIndustry//VRC BAND DB.//JA','CALSCALE:GREGORIAN','BEGIN:VEVENT',`UID:${encodeURIComponent(event.id)}@serieindustry.com`,`DTSTAMP:${utc(stamp)}`,`DTSTART:${utc(event.startsAt)}`,`DTEND:${utc(event.endsAt)}`,`SUMMARY:${text(event.title)}`,`DESCRIPTION:${text(description(event,pageUrl))}`,`LOCATION:${text(event.venueName || event.place)}`,`URL:${pageUrl.replace(/[\r\n]/g,'')}`,'END:VEVENT','END:VCALENDAR'].map(fold).join('\r\n')+'\r\n'
}
