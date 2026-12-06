<script setup lang="ts">
defineProps<{ id: string; name: string }>();
const baseUrl = import.meta.env.BASE_URL;
</script>

<template>
  <div class="service-experience">
    <div class="service-window-bar">
      <span class="window-dots" aria-hidden="true"><i></i><i></i><i></i></span
      ><span>{{ name }}</span
      ><a
        :href="`${baseUrl}showcases/${id}/index.html`"
        target="_blank"
        rel="noopener noreferrer"
        >큰 화면으로 열기</a
      >
    </div>
    <iframe
      :src="`${baseUrl}showcases/${id}/index.html`"
      :title="`${name} 서비스 화면 체험`"
      loading="lazy"
      allow="clipboard-write"
    />
  </div>
</template>
