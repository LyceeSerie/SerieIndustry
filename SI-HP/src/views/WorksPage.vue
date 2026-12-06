<template>
  <div class="tweet-container">
    <div v-for="work in works" :key="work.id">
      <h2>{{ work.title }}</h2>
      <div v-html="work.html"></div>
    </div>
  </div>
</template>

<script setup>
import { onMounted } from 'vue'
import worksData from '../data/works.json'

const works = worksData.works.filter(work => work.id && work.title && work.html)

onMounted(() => {
  if (!(window.twttr && window.twttr.widgets)) {
    const script = document.createElement('script')
    script.src = "https://platform.twitter.com/widgets.js"
    script.async = true
    script.charset = "utf-8"
    document.body.appendChild(script)
  } else {
    window.twttr.widgets.load()
  }
})
</script>

<style lang="css" scoped>
h2{
  color: #000;
  padding: 30px 0 0 0;
  word-break: keep-all;
  overflow-wrap: break-word;
  line-height: 1.4;
}

.tweet-container {
  overflow: auto;
  scrollbar-width: none;
  -ms-overflow-style: none;  
  -webkit-overflow-scrolling: touch;
  width: 100%;
  word-break: normal;
  overflow-wrap: break-word;
}

/* Chrome, Edge, Safari */
.tweet-container::-webkit-scrollbar {
  display: none;
}

@media (max-width: 768px) {
  .tweet-container {
    width: 80%;
    margin: 0 auto;
  }
}
</style>
