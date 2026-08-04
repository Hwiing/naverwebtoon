<template>
  <section class="dashboard-card">
    <slot />
  </section>
</template>

<style scoped>
.dashboard-card {
  overflow: hidden;
  min-width: 0;
  max-width: 100%;
  border: 1px solid rgb(255 255 255 / 16%);
  border-radius: 22px;
  background:
    linear-gradient(145deg, rgb(36 54 78 / 58%), rgb(13 26 47 / 48%));
  box-shadow:
    inset 0 1px 0 rgb(255 255 255 / 9%),
    0 16px 40px rgb(0 8 24 / 16%);
  backdrop-filter: blur(22px) saturate(130%);
  -webkit-backdrop-filter: blur(22px) saturate(130%);
}
</style>
