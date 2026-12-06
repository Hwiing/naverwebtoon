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
import ServiceExperience from "../components/ServiceExperience.vue";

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
  { id: "problem", label: "문제 정의" },
  { id: "implementation", label: "구현 과정" },
  { id: "results", label: "실험 결과" },
  { id: "demo", label: "기능 체험" },
];
const baseUrl = import.meta.env.BASE_URL;
const serviceName = computed(
  () =>
    ({ dongne: "동네클라우드", nonhee: "논희", evidence: "애드체키" })[
      props.id as "dongne" | "nonhee" | "evidence"
    ] ?? "HarborAI",
);
const technicalTitle = computed(
  () =>
    ({
      dongne: "검색 조건과 결과 직접 비교",
      nonhee: "전사 오류와 CER 직접 비교",
      evidence: "구조화한 근거와 입력량 비교",
    })[props.id as "dongne" | "nonhee" | "evidence"],
);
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
    <section id="problem" class="problem-section">
      <h2>문제 정의</h2>
      <p v-if="project.context" class="project-context">
        {{ project.context }}
      </p>
      <p>{{ project.problem }}</p>
    </section>
    <section id="implementation" class="implementation-section">
      <h2>구현 과정</h2>
      <div class="implementation-grid">
        <div v-for="step in project.steps" :key="step.title">
          <h3>{{ step.title }}</h3>
          <p>{{ step.body }}</p>
        </div>
      </div>
      <figure v-if="id !== 'vessel'" class="service-snapshot">
        <img
          :src="`${baseUrl}screenshots/${id}.png`"
          :alt="`${serviceName} 서비스 화면`"
          width="1440"
          height="1000"
          loading="lazy"
        />
      </figure>
    </section>
    <ResearchResults :research="record" :key="id" />
    <section id="demo" class="interactive-section">
      <div class="demo-section-heading">
        <h2>기능 체험</h2>
        <span class="demo-mode">예시 데이터</span>
      </div>
      <template v-if="id !== 'vessel'"
        ><ServiceExperience :id="id" :name="serviceName" />
        <details class="technical-demo">
          <summary>{{ technicalTitle }}</summary>
          <component :is="demos[id]" :key="id" /></details
      ></template>
      <VesselDemo v-else />
    </section>
    <RouterLink :to="`/projects/${nextProject.id}`" class="next-case"
      ><span>다음 프로젝트</span
      ><strong>{{ nextProject.shortTitle }}</strong></RouterLink
    >
  </article>
</template>
