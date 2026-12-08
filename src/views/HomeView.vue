<script setup lang="ts">
import { computed } from "vue";
import { useRoute } from "vue-router";
import { projects } from "../data/projects";
import ProjectCard from "../components/ProjectCard.vue";

const route = useRoute();
const query = computed(() =>
  typeof route.query.q === "string" ? route.query.q.trim() : "",
);
const visibleProjects = computed(() =>
  projects.filter((project) =>
    `${project.title} ${project.service} ${project.tags.join(" ")} ${project.summary} ${project.category} ${project.role} ${project.overview}`
      .toLowerCase()
      .includes(query.value.toLowerCase()),
  ),
);
</script>

<template>
  <div class="home-page page-width">
    <section class="projects-section" aria-labelledby="projects-title">
      <div class="section-heading">
        <h1 id="projects-title">{{ query ? "검색 결과" : "프로젝트" }}</h1>
      </div>
      <div v-if="query" class="search-context">
        <span>“{{ query }}”</span><RouterLink to="/">검색 초기화</RouterLink>
      </div>
      <div v-if="visibleProjects.length" class="project-grid">
        <ProjectCard
          v-for="project in visibleProjects"
          :key="project.id"
          :project="project"
        />
      </div>
      <div v-else class="empty-state">
        <h2>검색 결과가 없습니다</h2>
        <RouterLink to="/" class="button button-outline"
          >전체 프로젝트 보기</RouterLink
        >
      </div>
    </section>
  </div>
</template>
