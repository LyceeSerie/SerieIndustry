// Compare Unicode code points, retaining exact whitespace and line breaks.
export function reviewDiff(before, after) {
  const old = Array.from(before)
  const next = Array.from(after)
  let start = 0
  let end = 0
  while (start < Math.min(old.length, next.length) && old[start] === next[start]) start++
  while (end < Math.min(old.length, next.length) - start && old[old.length-1-end] === next[next.length-1-end]) end++
  const a = old.slice(start, old.length-end)
  const b = next.slice(start, next.length-end)
  const removed = [], added = []
  function append(output, text, changed) {
    if (!text) return
    const last = output[output.length-1]
    if (last?.changed === changed) last.text += text
    else output.push({ text, changed })
  }
  for (const output of [removed, added]) append(output, old.slice(0,start).join(''), false)
  // Bound work for two largely unrelated long texts.
  if (a.length * b.length <= 1_000_000 && a.length && b.length) {
    const stride = b.length+1
    const lengths = new Uint16Array((a.length+1)*stride)
    for (let i=a.length-1;i>=0;i--) for (let j=b.length-1;j>=0;j--) {
      const at=i*stride+j
      lengths[at]=a[i]===b[j] ? lengths[at+stride+1]+1 : Math.max(lengths[at+stride],lengths[at+1])
    }
    let i=0,j=0
    while(i<a.length && j<b.length){
      if(a[i]===b[j]){
        append(removed,a[i++],false)
        append(added,b[j++],false)
      }else if(lengths[(i+1)*stride+j]>=lengths[i*stride+j+1]){
        append(removed,a[i++],true)
      }else{
        append(added,b[j++],true)
      }
    }
    append(removed,a.slice(i).join(''),true)
    append(added,b.slice(j).join(''),true)
  } else {
    append(removed,a.join(''),true)
    append(added,b.join(''),true)
  }
  if(end)for(const output of [removed,added])append(output,old.slice(-end).join(''),false)
  return { removed, added }
}
