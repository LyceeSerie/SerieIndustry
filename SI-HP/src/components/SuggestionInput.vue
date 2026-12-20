<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, useId } from 'vue'
import { filterSuggestions } from '../registration/suggestions.mjs'
const props=defineProps<{modelValue:string;options:string[];label:string;maxLength?:number;form?:string;placeholder?:string;keepOpenOnSelect?:boolean}>()
const emit=defineEmits<{'update:modelValue':[value:string];select:[value:string]}>()
const id=useId(),root=ref<HTMLElement|null>(null),input=ref<HTMLInputElement|null>(null),opened=ref(false),active=ref(-1)
const matches=computed(()=>filterSuggestions(props.options,props.modelValue))
function choose(value:string){
  if(input.value?.matches(':disabled'))return
  emit('update:modelValue',value)
  opened.value=props.keepOpenOnSelect
  active.value=-1
  input.value?.focus()
  emit('select',value)
}
function outside(event:PointerEvent){if(root.value&&!event.composedPath().includes(root.value))opened.value=false}
function blur(event:FocusEvent){if(!root.value?.contains(event.relatedTarget as Node|null))opened.value=false}
function key(event:KeyboardEvent){
  if(event.isComposing)return
  if(event.key==='Escape'){opened.value=false;event.stopPropagation()}
  if(event.key==='ArrowDown'||event.key==='ArrowUp'){
    event.preventDefault();opened.value=true
    active.value=matches.value.length?(active.value+(event.key==='ArrowDown'?1:-1)+matches.value.length)%matches.value.length:-1
    document.getElementById(`${id}-${active.value}`)?.scrollIntoView({block:'nearest'})
  }
  if(event.key==='Enter'&&opened.value&&active.value>=0&&matches.value[active.value]){event.preventDefault();choose(matches.value[active.value]!)}
}
onMounted(()=>document.addEventListener('pointerdown',outside))
onUnmounted(()=>document.removeEventListener('pointerdown',outside))
</script>
<template>
  <div ref="root" class="suggestion-input" @focusout="blur">
    <label :for="id">{{ label }}</label>
    <input :id="id" ref="input" :value="modelValue" :form="form" :maxlength="maxLength??1000" :placeholder="placeholder" role="combobox" autocomplete="off" :aria-expanded="opened&&matches.length>0" :aria-controls="`${id}-options`" aria-autocomplete="list" :aria-activedescendant="opened&&active>=0?`${id}-${active}`:undefined" @input="emit('update:modelValue',($event.target as HTMLInputElement).value);opened=true;active=-1" @focus="opened=true" @keydown="key">
    <ul v-if="opened&&matches.length" :id="`${id}-options`" role="listbox" :aria-label="label">
      <li v-for="(option,index) in matches" :id="`${id}-${index}`" :key="option" role="option" :aria-selected="active===index" @pointerdown.prevent="choose(option)">{{ option }}</li>
    </ul>
  </div>
</template>
<style scoped>
.suggestion-input{position:relative;min-width:0}.suggestion-input label{display:block;font-size:12px}.suggestion-input input{box-sizing:border-box;width:100%;height:44px;padding:10px;border:1px solid var(--db-border-input);border-radius:var(--db-radius-small);background:var(--db-surface-white);color:var(--db-text);font:inherit}.suggestion-input ul{position:absolute;z-index:15;top:100%;left:0;right:0;max-height:200px;overflow:auto;padding:4px;margin:2px 0 0;list-style:none;border:1px solid var(--db-border-input);border-radius:var(--db-radius-control);background:var(--db-surface-white);box-shadow:0 3px 12px var(--db-dropdown-shadow)}.suggestion-input li{padding:8px;cursor:pointer;overflow-wrap:anywhere;font-size:13px}.suggestion-input li:hover,.suggestion-input li[aria-selected=true]{background:var(--db-control-hover)}.suggestion-input input:focus-visible{outline:3px solid var(--db-focus-ring);outline-offset:2px}
</style>
