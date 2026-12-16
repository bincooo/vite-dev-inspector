<template>
  <footer class="footer">
    <div class="page-width footer-inner">
      <span>© {{ copyright }} Vite Dev Inspector</span>
      <a href="#top">
        返回顶部
        <Glyph name="top" />
      </a>
    </div>
  </footer>
</template>

<script setup>
import Glyph from './Glyph.vue';
defineProps({
  copyright: {
    type: [String, Number],
    default: () => new Date().getFullYear(),
  },
});
</script>
