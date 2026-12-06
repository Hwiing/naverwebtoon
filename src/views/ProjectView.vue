<script setup lang="ts">
import { computed } from "vue";
import { projects } from "../data/projects";
import { research } from "../data/research";
import { modelStructures } from "../data/modelStructures";
import ResearchResults from "../components/ResearchResults.vue";

const props = defineProps<{ id: string }>();
const project = computed(() => projects.find((item) => item.id === props.id)!);
const record = computed(() => research[props.id]!);
const nextProject = computed(
  () =>
    projects[
      (projects.findIndex((item) => item.id === props.id) + 1) % projects.length
    ]!,
);
const sections = [
  { id: "problem", label: "문제 정의" },
  { id: "implementation", label: "구현 과정" },
  { id: "results", label: "실험 결과" },
];
const baseUrl = import.meta.env.BASE_URL;
const serviceName = computed(
  () =>
    ({ dongne: "동네클라우드", nonhee: "논희", evidence: "애드체키" })[
      props.id as "dongne" | "nonhee" | "evidence"
    ] ?? "HarborAI",
);
const screenshots = computed(() => {
  if (props.id === "vessel") return [];
  if (props.id === "nonhee")
    return [
      { file: "nonhee-upload.png", alt: "논희 원고 사진 등록 화면" },
      { file: "nonhee.png", alt: "논희 맞춤법 검사 결과 화면" },
    ];
  return [{ file: `${props.id}.png`, alt: `${serviceName.value} 서비스 화면` }];
});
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
      <h2><span class="section-highlight">문제 정의</span></h2>
      <p v-if="project.context" class="project-context">
        {{ project.context }}
      </p>
      <p>{{ project.problem }}</p>
    </section>
    <section id="implementation" class="implementation-section">
      <h2><span class="section-highlight">구현 과정</span></h2>
      <div class="implementation-grid">
        <div v-for="step in project.steps" :key="step.title">
          <h3>{{ step.title }}</h3>
          <p>{{ step.body }}</p>
        </div>
      </div>
      <div
        v-if="screenshots.length"
        class="service-gallery"
        :class="{ 'gallery-pair': screenshots.length === 2 }"
      >
        <figure
          v-for="shot in screenshots"
          :key="shot.file"
          class="service-snapshot"
        >
          <a
            :href="`${baseUrl}screenshots/${shot.file}`"
            target="_blank"
            rel="noopener noreferrer"
            :aria-label="`${shot.alt} 원본 보기`"
          >
            <img
              :src="`${baseUrl}screenshots/${shot.file}`"
              :alt="shot.alt"
              loading="lazy"
            />
          </a>
        </figure>
      </div>
    </section>
    <ResearchResults
      :research="record"
      :model="modelStructures[id]!"
      :key="id"
    />
    <RouterLink :to="`/projects/${nextProject.id}`" class="next-case"
      ><span>다음 프로젝트</span
      ><strong>{{ nextProject.shortTitle }}</strong></RouterLink
    >
  </article>
</template>
