<script setup lang="ts">
import type { Project } from "../data/projects";
defineProps<{ project: Project }>();
const baseUrl = import.meta.env.BASE_URL;
</script>

<template>
  <RouterLink class="project-card" :to="`/projects/${project.id}`"
    ><div class="project-snapshot" :class="`snapshot-${project.id}`">
      <span
        v-if="project.id === 'vessel'"
        class="harbor-wordmark"
        role="img"
        aria-label="HARBOR 선박 식별"
        >HARBOR</span
      >
      <img
        v-else
        :src="`${baseUrl}${project.thumbnail ?? `screenshots/${project.id}.png`}`"
        :alt="project.thumbnailAlt ?? `${project.service} 실사용 화면`"
        width="1440"
        height="1000"
      />
    </div>
    <div class="card-title">
      <h3>{{ project.shortTitle }}</h3>
    </div>
    <p class="card-metric">{{ project.metric }}</p>
  </RouterLink>
</template>
