import { watch, type Ref } from 'vue'

/** Desktop mouse dragging complements wheel/touch scrolling without selecting rows. */
export function useDragScroll(pane: Ref<HTMLElement | null>) {
  watch(pane, (element, _, onCleanup) => {
    if (!element) return
    let start: { y: number; top: number; id: number } | null = null
    let dragged = false
    let suppressClick = false
    let clearClick: ReturnType<typeof setTimeout> | undefined
    function down(event: PointerEvent) {
      if (event.pointerType !== 'mouse' || event.button !== 0 || !matchMedia('(min-width:761px)').matches) return
      const target = event.target as Element
      if (target.closest('input,select,textarea,label,a,[contenteditable],button:not(.band-row),[role="button"]')) return
      start = { y: event.clientY, top: element!.scrollTop, id: event.pointerId }
      dragged = false
      suppressClick = false
    }
    function move(event: PointerEvent) {
      if (!start || event.pointerId !== start.id) return
      if (!dragged && Math.abs(event.clientY - start.y) < 6) return
      dragged = true
      suppressClick = true
      event.preventDefault()
      element!.scrollTop = start.top + start.y - event.clientY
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
