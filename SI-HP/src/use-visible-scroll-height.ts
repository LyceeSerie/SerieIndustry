import { onMounted, onUnmounted, onUpdated, type Ref } from 'vue'

export function visibleScrollHeight(top:number, height:number, offset=0) {
  return Math.max(0,offset+height-Math.max(top,offset))
}

/** A sticky sidebar can start below the header, so 100dvh alone is too tall. */
export function useVisibleScrollHeight(element:Ref<HTMLElement|null>) {
  let frame=0
  function measure() {
    frame=0
    const target=element.value
    if(!target)return
    const viewport=window.visualViewport
    const height=visibleScrollHeight(target.getBoundingClientRect().top,viewport?.height??window.innerHeight,viewport?.offsetTop??0)
    target.style.setProperty('--db-visible-list-height',`${height}px`)
  }
  function schedule(){if(!frame)frame=requestAnimationFrame(measure)}
  onMounted(()=>{
    window.addEventListener('scroll',schedule,{passive:true})
    window.addEventListener('resize',schedule,{passive:true})
    window.visualViewport?.addEventListener('resize',schedule,{passive:true})
    window.visualViewport?.addEventListener('scroll',schedule,{passive:true})
    schedule()
  })
  onUpdated(schedule)
  onUnmounted(()=>{
    cancelAnimationFrame(frame)
    window.removeEventListener('scroll',schedule)
    window.removeEventListener('resize',schedule)
    window.visualViewport?.removeEventListener('resize',schedule)
    window.visualViewport?.removeEventListener('scroll',schedule)
  })
}
