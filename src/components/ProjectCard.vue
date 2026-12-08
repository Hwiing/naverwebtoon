<script setup lang="ts">
import type { Project } from "../data/projects";
import { catalog } from "../data/catalog";
import ServiceIcon from "./ServiceIcon.vue";
defineProps<{ project: Project }>();
</script>

<template>
  <RouterLink class="project-card" :to="`/projects/${project.id}`">
    <ServiceIcon :kind="project.id" outline />
    <div class="card-body">
      <div class="card-title">
        <h3>{{ project.shortTitle }}</h3>
        <svg
          class="card-arrow"
          viewBox="0 0 20 20"
          fill="none"
          aria-hidden="true"
        >
          <path d="M4 10h11m-5-5 5 5-5 5" />
        </svg>
      </div>
      <p class="card-description">{{ catalog[project.id]!.description }}</p>
      <p class="card-metric">{{ project.metric }}</p>
    </div>
  </RouterLink>
</template>
