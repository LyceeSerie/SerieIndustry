import { watch, type Ref } from 'vue'

/** Desktop mouse dragging complements wheel/touch scrolling without selecting rows. */
export function useDragScroll(pane: Ref<HTMLElement | null>, axis: 'x' | 'y' = 'y') {
  watch(pane, (element, _, onCleanup) => {
    if (!element) return
    const horizontal = axis === 'x'
    const scrollPosition = horizontal ? 'scrollLeft' : 'scrollTop'
    const pointerPosition = horizontal ? 'clientX' : 'clientY'
    let start: { pointer: number; scroll: number; id: number } | null = null
    let dragged = false
    let suppressClick = false
    let clearClick: ReturnType<typeof setTimeout> | undefined
    function down(event: PointerEvent) {
      if (event.pointerType !== 'mouse' || event.button !== 0) return
      if (horizontal ? element!.scrollWidth <= element!.clientWidth : !matchMedia('(min-width:761px)').matches) return
      const target = event.target as Element
      if (target.closest('input,select,textarea,label,a,[contenteditable],button:not(.band-row),[role="button"]')) return
      start = { pointer: event[pointerPosition], scroll: element![scrollPosition], id: event.pointerId }
      dragged = false
      suppressClick = false
    }
    function move(event: PointerEvent) {
      if (!start || event.pointerId !== start.id) return
      const distance = start.pointer - event[pointerPosition]
      if (!dragged && Math.abs(distance) < 6) return
      if (horizontal && !dragged) element!.setPointerCapture(event.pointerId)
      dragged = true
      suppressClick = true
      event.preventDefault()
      element![scrollPosition] = start.scroll + distance
    }
    function end() {
      start = null
      clearTimeout(clearClick)
      clearClick = setTimeout(() => { suppressClick = false }, 0)
    }
    function click(event: MouseEvent) {
      if (!suppressClick) return
      event.preventDefault()
      event.stopImmediatePropagation()
    }
    function nativeDrag(event: DragEvent) { event.preventDefault() }
    element.addEventListener('pointerdown', down)
    element.addEventListener('click', click, true)
    element.addEventListener('dragstart', nativeDrag)
    window.addEventListener('pointermove', move, { passive: false })
    window.addEventListener('pointerup', end)
    window.addEventListener('pointercancel', end)
    window.addEventListener('blur', end)
    onCleanup(() => {
      clearTimeout(clearClick)
      element.removeEventListener('pointerdown', down)
      element.removeEventListener('click', click, true)
      element.removeEventListener('dragstart', nativeDrag)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', end)
      window.removeEventListener('pointercancel', end)
      window.removeEventListener('blur', end)
    })
  }, { flush: 'post' })
}
