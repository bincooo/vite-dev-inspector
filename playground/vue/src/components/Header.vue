<template>
  <header class="header" :class="{ fixed }">
    <div class="page-width header-inner">
      <Logo size="large" href="/" />
      <NavBar mode="horizontal" :items="navItems" />
    </div>
  </header>
</template>

<script setup>
import Logo from './Logo.vue';
import NavBar from './NavBar.vue';

defineProps({
  fixed: Boolean,
  theme: { type: String, default: 'light' },
});

const navItems = [
  { label: '在线演示', href: '#top', current: true },
  { label: '使用文档', href: 'https://bincooo.github.io/vite-dev-inspector' },
  {
    label: 'GitHub',
    href: 'https://github.com/bincooo/vite-dev-inspector',
    github: true,
  },
];
</script>
