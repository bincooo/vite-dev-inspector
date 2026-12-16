<template>
  <a :href="href" class="logo">
    <svg class="logo-icon" viewBox="0 0 32 32" aria-hidden="true">
      <rect x="1" y="1" width="13" height="13" rx="3.2" fill="#10b981" />
      <rect x="17" y="1" width="13" height="13" rx="3.2" fill="#3794f6" />
      <rect x="1" y="17" width="13" height="13" rx="3.2" fill="#39c7ae" />
      <path
        d="M17 17l14 5.4-6.1 2.2-2.3 6.3Z"
        fill="currentColor"
        stroke="currentColor"
        stroke-linejoin="round"
        stroke-width="1.6"
      />
    </svg>
    <span class="logo-text">Vite Dev Inspector</span>
  </a>
</template>

<script setup>
defineProps({
  size: { type: String, default: 'medium' },
  href: { type: String, default: '/' },
});
</script>
