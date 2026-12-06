<template>
  <div class="form-container">
    <iframe src="https://docs.google.com/forms/d/e/1FAIpQLSfCkqBf6QmNgZIds2IXQvbmaE-6BFJxWn0vaJ6XQUGxYxyj4A/viewform"
      frameborder="0" marginheight="0" marginwidth="0">
      読み込んでいます…
    </iframe>
  </div>
</template>

<style scoped>
.form-container {
  box-sizing: border-box;
  width: 100%;
  height: 100%;
  min-height: 0;
  overflow: hidden;
  display: flex;
  justify-content: flex-start;
  padding: 30px 0 0 0;
}

iframe {
  width: min(640px, 100%);
  height: 100%;
  min-height: 0;
  border: none;
}
</style>
