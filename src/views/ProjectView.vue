<script setup lang="ts">
import { computed } from "vue";
import type { Component } from "vue";
import { projects } from "../data/projects";
import { research } from "../data/research";
import ResearchResults from "../components/ResearchResults.vue";
import SearchDemo from "../components/demos/SearchDemo.vue";
import OcrDemo from "../components/demos/OcrDemo.vue";
import EvidenceDemo from "../components/demos/EvidenceDemo.vue";
import VesselDemo from "../components/demos/VesselDemo.vue";

const props = defineProps<{ id: string }>();
const project = computed(() => projects.find((item) => item.id === props.id)!);
const record = computed(() => research[props.id]!);
const nextProject = computed(
  () =>
    projects[
      (projects.findIndex((item) => item.id === props.id) + 1) % projects.length
    ]!,
);
const demos: Record<string, Component> = {
  dongne: SearchDemo,
  nonhee: OcrDemo,
  evidence: EvidenceDemo,
  vessel: VesselDemo,
};
const sections = [
  { id: "demo", label: "기능 체험" },
  { id: "results", label: "실험 결과" },
  { id: "implementation", label: "구현 과정" },
];
function scrollToSection(id: string) {
  document.getElementById(id)?.scrollIntoView({
    behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ? "instant"
      : "smooth",
    block: "start",
  });
}
</script>

<template>
  <article class="detail-page page-width">
    <header class="case-header">
      <div>
        <p class="case-service">{{ project.service }}</p>
        <h1>{{ project.title }}</h1>
        <p class="case-summary">{{ project.summary }}</p>
      </div>
      <div class="case-links">
        <a :href="record.repository" target="_blank" rel="noopener noreferrer"
          >GitHub</a
        ><a
          v-if="project.url"
          :href="project.url"
          target="_blank"
          rel="noopener noreferrer"
          >서비스</a
        ><RouterLink to="/">전체 프로젝트</RouterLink>
      </div>
    </header>
    <nav class="detail-nav" aria-label="프로젝트 목차">
      <button
        v-for="section in sections"
        :key="section.id"
        type="button"
        @click="scrollToSection(section.id)"
      >
        {{ section.label }}
      </button>
    </nav>
    <section id="demo" class="interactive-section">
      <div class="demo-section-heading">
        <h2>{{ record.demoTitle }}</h2>
        <span class="demo-mode">{{ record.demoMode }}</span>
      </div>
      <component :is="demos[id]" :key="id" />
    </section>
    <ResearchResults :research="record" :key="id" />
    <section id="implementation" class="implementation-section">
      <h2>구현 과정</h2>
      <p>{{ project.problem }}</p>
      <div class="implementation-grid">
        <div v-for="step in project.steps" :key="step.title">
          <h3>{{ step.title }}</h3>
          <p>{{ step.body }}</p>
        </div>
      </div>
    </section>
    <RouterLink :to="`/projects/${nextProject.id}`" class="next-case"
      ><span>다음 프로젝트</span
      ><strong>{{ nextProject.shortTitle }}</strong></RouterLink
    >
  </article>
</template>
