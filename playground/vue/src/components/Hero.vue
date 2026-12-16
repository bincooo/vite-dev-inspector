<template>
  <section
    class="hero"
    :style="{ '--hero-height': height }"
    aria-labelledby="designer-title"
  >
    <div class="hero-eyebrow">
      Vue 3
      <span>/</span>
      Playground
    </div>
    <h1 id="designer-title" class="hero-title">页面设计器</h1>
    <p class="hero-desc">
      直接在页面上选取组件，
      <span>实时编辑 Vue 源码。</span>
    </p>
    <div v-if="dev" class="hero-actions">
      <button type="button" class="launch" @click="inspect">
        <Glyph name="inspect" />
        开启审查
      </button>
      <span class="shortcut" aria-label="快捷键 Alt + Shift + I">
        <kbd>Alt</kbd>
        +
        <kbd>Shift</kbd>
        +
        <kbd>I</kbd>
      </span>
      <span class="inspect-status">
        <Glyph name="inspect" />
        审查中
        <kbd>Esc</kbd>
        退出
      </span>
    </div>
    <a v-else class="launch" href="#components">浏览组件示例 ↓</a>
  </section>
</template>

<script setup>
import Glyph from './Glyph.vue';

defineProps({ height: { type: String, default: '320px' } });
const dev = import.meta.env.DEV;

// 使用插件自己的开关，不复制审查逻辑。
function inspect() {
  globalThis.document.querySelector('.__vdi-gear-btn')?.click();
}
</script>
