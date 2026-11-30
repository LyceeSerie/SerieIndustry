import { ref } from 'vue'

/** Native modal focus trapping, Escape handling and focus restoration are browser-managed. */
export function useNativeDialog() {
  const dialog = ref<HTMLDialogElement | null>(null)
  function open() {
    if (dialog.value && !dialog.value.open) dialog.value.showModal()
  }
  function close() { dialog.value?.close() }
  function closeOutside(event: MouseEvent) {
    const element = dialog.value
    if (!element || event.target !== element) return
    const bounds = element.getBoundingClientRect()
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) close()
  }
  return { dialog, open, close, closeOutside }
}
