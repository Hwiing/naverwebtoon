<script setup lang="ts">
import type { Project } from "../data/projects";
import ProjectCover from "./ProjectCover.vue";
defineProps<{ project: Project }>();
</script>

<template>
  <RouterLink class="project-card" :to="`/projects/${project.id}`"
    ><ProjectCover :project="project" />
    <div class="card-title">
      <h3>{{ project.shortTitle }}</h3>
    </div>
    <p class="card-metric">{{ project.metric }}</p>
    <p class="card-summary">{{ project.summary }}</p>
    <span class="card-try">체험하기</span></RouterLink
  >
</template>
