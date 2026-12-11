<!-- Menu.vue -->
<template>
  <aside class="side-menu" :class="{ open: menuOpen, 'desktop-on-mobile': desktopOnMobile }">
    <button
      class="menu-toggle"
      type="button"
      :aria-expanded="menuOpen"
      aria-controls="site-navigation"
      :aria-label="menuOpen ? 'メニューを閉じる' : 'メニューを開く'"
      @click="menuOpen = !menuOpen"
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
        <path v-if="menuOpen" d="M5 5l14 14M19 5 5 19" />
        <path v-else d="M4 6h16M4 12h16M4 18h16" />
      </svg>
    </button>

    <nav id="site-navigation" class="menu-panel" aria-label="サイトメニュー">
      <ul>
        <li><RouterLink to="/Booth" @click="closeMenu">Booth</RouterLink></li>
        <li><RouterLink to="/Tou" @click="closeMenu">商品利用規約</RouterLink></li>
        <li><RouterLink to="/Form" @click="closeMenu">依頼受付</RouterLink></li>
        <li><RouterLink to="/Schedule" @click="closeMenu">Schedule</RouterLink></li>
        <li><RouterLink to="/Contact" @click="closeMenu">Contact</RouterLink></li>
        <li><RouterLink to="/Mov" @click="closeMenu">Youtube</RouterLink></li>
        <li><RouterLink to="/Works" @click="closeMenu">Works</RouterLink></li>
      </ul>
    </nav>
  </aside>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'

withDefaults(defineProps<{ desktopOnMobile?: boolean }>(), {
  desktopOnMobile: false
})

const menuOpen = ref(false)
const route = useRoute()
const closeMenu = () => { menuOpen.value = false }
const handleKeydown = (event: KeyboardEvent) => {
  if (event.key === 'Escape') closeMenu()
}

onMounted(() => window.addEventListener('keydown', handleKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', handleKeydown))
watch(() => route.fullPath, closeMenu)
</script>

<style scoped>
.side-menu {
  position: absolute;
  z-index: 20;
  width: 200px;
  background-color: rgba(255, 255, 255, 0);
  height: 100vh;
  right: 0;  
  padding: 2%;
  box-sizing: border-box;
}

.menu-toggle {
  display: none;
}

.menu-panel ul {
  list-style: none;
  padding: 0;
  text-align: right;
  font-size: large;
}

.menu-panel li {
  margin-bottom: 1em;
}

.menu-panel a {
  text-decoration: none;
  color: #333;
}

.menu-panel a:hover,
.menu-panel a:focus-visible,
.menu-panel a.router-link-active {
  color: #666;
}

@media (max-width: 768px) {
  .side-menu {
    position: relative;
    top: auto;
    right: auto;
    z-index: 30;
    justify-self: end;
    width: 6em;
    height: 6em;
    padding: 0;
  }

  .menu-toggle {
    position: relative;
    z-index: 2;
    display: grid;
    place-items: center;
    width: 100%;
    height: 100%;
    padding: 0;
    border: 0;
    border-radius: 0;
    background: transparent;
    color: #333;
    box-shadow: none;
  }

  .menu-toggle svg {
    width: 3em;
    height: 3em;
  }

  .menu-toggle:focus-visible {
    outline: 3px solid #9ca3af;
    outline-offset: 3px;
  }

  .menu-panel {
    position: fixed;
    inset: 0;
    z-index: 1;
    box-sizing: border-box;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 100vw;
    height: 100vh;
    height: 100dvh;
    max-height: none;
    padding: 8em 2em 2em;
    overflow-y: auto;
    overscroll-behavior: contain;
    border: 0;
    border-radius: 0;
    background: #fff;
    box-shadow: none;
    opacity: 0;
    visibility: hidden;
    pointer-events: none;
    transition: opacity 0.2s ease, visibility 0.2s;
  }

  .side-menu.open .menu-panel {
    opacity: 1;
    visibility: visible;
    pointer-events: auto;
  }

  .menu-panel ul {
    width: min(100%, 360px);
    margin: auto;
    text-align: center;
    font-size: clamp(1.25rem, 3vh, 1.75rem);
  }

  .menu-panel li {
    margin: 0;
  }

  .menu-panel a {
    display: block;
    padding: 12px 16px;
    border-radius: 0;
  }

  .menu-panel a:hover,
  .menu-panel a:focus-visible,
  .menu-panel a.router-link-active {
    background: #eee;
  }

  .side-menu.desktop-on-mobile {
    position: absolute;
    top: 0;
    right: 0;
    justify-self: auto;
    width: 200px;
    height: 100vh;
    height: 100dvh;
    padding: 2%;
  }

  .desktop-on-mobile .menu-toggle {
    display: none;
  }

  .desktop-on-mobile .menu-panel {
    position: static;
    inset: auto;
    display: block;
    width: auto;
    height: auto;
    max-height: none;
    padding: 0;
    overflow: visible;
    background: transparent;
    opacity: 1;
    visibility: visible;
    transform: none;
    pointer-events: auto;
  }

  .desktop-on-mobile .menu-panel ul {
    margin: 1em 0;
    text-align: right;
    font-size: large;
  }

  .desktop-on-mobile .menu-panel li {
    margin-bottom: 1em;
  }

  .desktop-on-mobile .menu-panel a {
    padding: 0;
    border-radius: 0;
    background: transparent;
  }
}
</style>
