<script setup lang="ts">
import { computed, ref, onMounted, onBeforeUnmount } from 'vue';
import { useRoute } from 'vue-router';
import SideMenu from './Menu.vue';

const route = useRoute();
const pageName = computed(() => {
  switch(route.name) {
    case 'Top': return '';
    case 'Works': return 'WORKS';
    case 'Booth': return 'Booth';
    case 'Contact': return 'Contact';
    case 'Tou': return '商品利用規約';
    case 'Youtube': return 'Youtube';
    case 'Form': return '依頼フォーム';
    case 'Schedule': return 'スケジュール';
    default: return 'ページ未定義';
  }
});

const titleRef = ref<HTMLElement | null>(null);
const leftMargin = ref('0px');
let resizeObserver: ResizeObserver | null = null;

const updateMargin = () => {
if (window.innerWidth <= 768) {
    leftMargin.value = '0px';
    return;
  }
  if (titleRef.value) {
    const width = titleRef.value.offsetWidth;
    const left = parseFloat(getComputedStyle(titleRef.value).left) || 0;
    leftMargin.value = `${left + width + 80}px`;
  }
};

onMounted(() => {
  updateMargin();

  // ウィンドウリサイズにも対応
  window.addEventListener('resize', updateMargin);

  // タイトルのサイズ変化を監視
  if (titleRef.value) {
    resizeObserver = new ResizeObserver(updateMargin);
    resizeObserver.observe(titleRef.value);
  }
});

onBeforeUnmount(() => {
  window.removeEventListener('resize', updateMargin);
  resizeObserver?.disconnect();
});
</script>

<template>
  <div class="layout">
    <main class="main-content">
      <header class="site-header">
        <router-link to="/" class="logo-link">
          <img src="/logo.png" class="logo" alt="Serie Industry" />
        </router-link>
        <div ref="titleRef" class="page-title">{{ pageName }}</div>
        <SideMenu :desktop-on-mobile="route.name === 'Top'" />
      </header>
      <div class="page-content" :style="{ marginLeft: leftMargin }">
        <router-view />
      </div>
    </main>
  </div>
</template>

<style scoped>
.layout {
  display: flex;
  height: 100vh;
  height: 100dvh;
  min-height: 0;
  width: 100vw;
  position: relative;
}

.main-content {
  flex: 1;
  position: relative;
  display: flex;
  justify-content: flex-start;
  align-items: center;
  background-color: #fff;
}

.site-header {
  display: contents;
}

.logo-link {
  position: absolute;
  top: 1em;
  left: 1em;
  z-index: 10;
}

.logo {
  height: 6em;
  cursor: pointer;
  transition: filter 300ms;
}

.page-title {
  position: absolute;
  left: 2em;
  top: 50%;
  transform: translateY(-50%);
  font-size: 3em;
  font-weight: bold;
  color: #333;
  white-space: nowrap;
  z-index: 10;
}

.page-content {
  position: relative;
  margin-left: 16px;
  margin-right: 16px;
  display: flex;
  flex-direction: column;
  justify-content: flex-start;
  align-items: flex-start;
  width: 100%;
  height: 100%;
  overflow-y: auto;
  box-sizing: border-box;
}

/* スマホ用: 幅 768px 以下 */
@media (max-width: 768px) {
  .layout {
    flex-direction: column; /* 縦並び */
  }

  .main-content {
    flex-direction: column;
    justify-content: flex-start;
    align-items: stretch;
    position: relative;
    min-height: 0;
    overflow: hidden;
  }

  .site-header {
    position: relative;
    z-index: 20;
    display: grid;
    grid-template-columns: 6em minmax(0, 1fr) 6em;
    align-items: center;
    flex: 0 0 8em;
    box-sizing: border-box;
    width: 100%;
    height: 8em;
    padding: 1em;
    background: #fff;
  }

  .logo-link {
    position: static;
    z-index: auto;
    display: flex;
    align-items: center;
    justify-self: start;
    width: 6em;
    height: 6em;
  }

  .logo {
    display: block;
    max-width: 100%;
    height: 6em;
    object-fit: contain;
  }

  .page-title {
    position: static;
    left: auto;
    top: auto;
    transform: none;
    min-width: 0;
    width: auto;
    margin: 0;
    overflow: hidden;
    font-size: clamp(1rem, 5vw, 2em);
    text-align: center;
    text-overflow: ellipsis;
    z-index: auto;
  }

  .page-content {
    margin-left: 0;
    margin-right: 0;
    width: 100%;
    height: auto;
    min-height: 0;
    flex: 1;
  }

}
</style>
