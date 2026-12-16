<template>
  <article class="card" :class="[shadow && `shadow-${shadow}`]">
    <span class="card-icon">
      <Glyph v-if="['select', 'edit', 'menu'].includes(icon)" :name="icon" />
      <template v-else>{{ icon }}</template>
    </span>
    <h3 class="card-title">{{ title }}</h3>
    <p v-if="desc" class="card-desc">{{ desc }}</p>
  </article>
</template>

<script setup>
import Glyph from './Glyph.vue';

defineProps({
  title: { type: String, required: true },
  icon: { type: String, default: 'select' },
  shadow: { type: String, default: 'none' },
  desc: { type: String, default: '' },
});
</script>
