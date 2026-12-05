<script setup lang="ts">
import type { Project } from "../data/projects";
import ProjectCover from "./ProjectCover.vue";

defineProps<{ project: Project }>();
</script>

<template>
  <RouterLink class="project-card" :to="`/projects/${project.id}`">
    <ProjectCover :project="project" />
    <div class="card-title">
      <span class="work-badge">완결</span>
      <h3>{{ project.shortTitle }}</h3>
    </div>
    <p class="card-service">{{ project.service }}</p>
    <p class="card-summary">{{ project.summary }}</p>
    <div class="card-tags">
      <span v-for="tag in project.tags.slice(0, 2)" :key="tag">#{{ tag }}</span>
    </div>
  </RouterLink>
</template>
