<script setup lang="ts">
import { computed } from "vue";
import { useRoute } from "vue-router";
import { projects } from "../data/projects";
import ProjectCard from "../components/ProjectCard.vue";
import ServiceIcon from "../components/ServiceIcon.vue";
import { catalog } from "../data/catalog";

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
    <nav class="service-categories" aria-label="프로젝트 분야">
      <RouterLink
        to="/"
        class="category-link category-featured"
        aria-current="page"
      >
        <ServiceIcon kind="featured" /><span>프로젝트 목차</span>
      </RouterLink>
      <RouterLink
        v-for="project in projects"
        :key="project.id"
        :to="`/projects/${project.id}`"
        class="category-link"
        :aria-label="`${catalog[project.id]!.category} · ${project.shortTitle}`"
      >
        <ServiceIcon :kind="project.id" /><span>{{
          catalog[project.id]!.category
        }}</span>
      </RouterLink>
    </nav>
    <div class="cloud-featured" :class="{ 'is-search': query }">
      <aside class="featured-visual" aria-hidden="true">
        <p>프로젝트 목차</p>
        <svg class="featured-art" viewBox="0 0 300 450" fill="none">
          <defs>
            <linearGradient
              id="cloud-ribbon"
              x1="80"
              y1="50"
              x2="290"
              y2="440"
              gradientUnits="userSpaceOnUse"
            >
              <stop stop-color="#254176" />
              <stop offset="1" stop-color="#0085de" />
            </linearGradient>
            <linearGradient
              id="cloud-wave"
              x1="0"
              y1="440"
              x2="300"
              y2="440"
              gradientUnits="userSpaceOnUse"
            >
              <stop stop-color="#02babf" />
              <stop offset="1" stop-color="#0089bd" />
            </linearGradient>
          </defs>
          <path
            d="m197 40 149 160v250H91L23 288c-25-58-6-98 32-139Z"
            fill="url(#cloud-ribbon)"
          />
          <path
            d="M-41 450 62 345c41-42 117-43 175-20l101 41v84Z"
            fill="url(#cloud-wave)"
          />
        </svg>
      </aside>
      <section
        class="projects-section catalog-panel"
        aria-labelledby="projects-title"
      >
        <div class="section-heading">
          <h1 id="projects-title">
            {{ query ? "검색 결과" : "저의 프로젝트에 대해 소개합니다." }}
          </h1>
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
  </div>
</template>
