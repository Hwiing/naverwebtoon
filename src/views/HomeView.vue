<script setup lang="ts">
import { computed, ref } from "vue";
import { useRoute } from "vue-router";
import { projects } from "../data/projects";
import ProjectCard from "../components/ProjectCard.vue";

const route = useRoute();
const activeFilter = ref("전체");
const filters = ["전체", "모델 학습", "데이터 · 검색"];
const query = computed(() =>
  typeof route.query.q === "string" ? route.query.q.trim() : "",
);
const visibleProjects = computed(() =>
  projects.filter((project) => {
    const categoryMatch =
      activeFilter.value === "전체" ||
      (activeFilter.value === "모델 학습" &&
        ["dongne", "nonhee", "vessel"].includes(project.id)) ||
      (activeFilter.value === "데이터 · 검색" &&
        ["dongne", "evidence", "vessel"].includes(project.id));
    return (
      categoryMatch &&
      `${project.title} ${project.service} ${project.tags.join(" ")} ${project.summary} ${project.category} ${project.role} ${project.overview}`
        .toLowerCase()
        .includes(query.value.toLowerCase())
    );
  }),
);
function resetFilters() {
  activeFilter.value = "전체";
}
</script>

<template>
  <div class="home-page page-width">
    <section class="projects-section" aria-labelledby="projects-title">
      <div class="section-heading">
        <h1 id="projects-title">{{ query ? "검색 결과" : "프로젝트" }}</h1>
        <span class="count-badge">{{ visibleProjects.length }}</span>
      </div>
      <div class="filter-toolbar">
        <div class="filter-tabs" aria-label="프로젝트 분류">
          <button
            v-for="filter in filters"
            :key="filter"
            type="button"
            :class="{ active: activeFilter === filter }"
            :aria-pressed="activeFilter === filter"
            @click="activeFilter = filter"
          >
            {{ filter }}
          </button>
        </div>
      </div>
      <div v-if="query" class="search-context">
        <span>“{{ query }}”</span
        ><RouterLink to="/" @click="resetFilters">검색 초기화</RouterLink>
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
        <RouterLink to="/" class="button button-outline" @click="resetFilters"
          >전체 프로젝트 보기</RouterLink
        >
      </div>
    </section>
  </div>
</template>
