<script setup lang="ts">
import { computed } from "vue";
import { projects } from "../data/projects";
import ProjectCover from "../components/ProjectCover.vue";

const props = defineProps<{ id: string }>();
const project = computed(() => projects.find((item) => item.id === props.id)!);
const projectIndex = computed(() =>
  projects.findIndex((item) => item.id === props.id),
);
const nextProject = computed(
  () => projects[(projectIndex.value + 1) % projects.length]!,
);
const sections = [
  { id: "overview", label: "프로젝트 소개" },
  { id: "approach", label: "문제와 접근" },
  { id: "results", label: "결과" },
  { id: "materials", label: "추가할 자료" },
];

function scrollToSection(id: string) {
  document
    .getElementById(id)
    ?.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
      block: "start",
    });
}
</script>

<template>
  <article class="detail-page page-width">
    <div class="breadcrumb">
      <RouterLink to="/">프로젝트 전체보기</RouterLink
      ><span aria-hidden="true">/</span><span>{{ project.shortTitle }}</span>
    </div>
    <header class="project-hero" :key="project.id">
      <div class="detail-cover">
        <ProjectCover :project="project" compact />
      </div>
      <div class="project-info">
        <div class="project-status">
          <span class="work-badge">완결</span><span>{{ project.category }}</span
          ><span class="project-position"
            >{{ String(projectIndex + 1).padStart(2, "0") }} / 04</span
          >
        </div>
        <h1>{{ project.title }}</h1>
        <p class="project-subtitle">{{ project.subtitle }}</p>
        <p class="project-author">
          Hwiing <span>·</span> {{ project.service }}
        </p>
        <p class="project-description">{{ project.overview }}</p>
        <div class="detail-tags">
          <span v-for="tag in project.tags" :key="tag">{{ tag }}</span>
        </div>
        <div class="hero-actions">
          <button
            class="button button-green"
            type="button"
            @click="scrollToSection('overview')"
          >
            프로젝트 읽기</button
          ><a
            v-if="project.url"
            :href="project.url"
            class="button button-outline"
            target="_blank"
            rel="noopener noreferrer"
            >서비스 방문</a
          ><RouterLink v-else to="/" class="button button-outline"
            >전체 프로젝트</RouterLink
          >
        </div>
      </div>
    </header>

    <nav class="detail-nav" aria-label="프로젝트 목차">
      <button
        v-for="section in sections"
        :key="section.id"
        type="button"
        @click="scrollToSection(section.id)"
      >
        {{ section.label }}</button
      ><RouterLink to="/">목록 보기</RouterLink>
    </nav>
    <div class="detail-layout">
      <div class="detail-main">
        <section id="overview" class="detail-section">
          <span class="detail-eyebrow">OVERVIEW</span>
          <h2>프로젝트 소개</h2>
          <p>{{ project.overview }}</p>
          <div class="pipeline" aria-label="프로젝트 처리 흐름">
            <div
              v-for="(step, index) in project.pipeline"
              :key="step"
              class="pipeline-step"
            >
              <span class="pipeline-number">{{
                String(index + 1).padStart(2, "0")
              }}</span
              ><strong>{{ step }}</strong
              ><span
                v-if="index < project.pipeline.length - 1"
                class="pipeline-connector"
                aria-hidden="true"
                >›</span
              >
            </div>
          </div>
        </section>
        <section id="approach" class="detail-section">
          <span class="detail-eyebrow">PROBLEM & APPROACH</span>
          <h2>어떤 문제를, 어떻게 풀었나요?</h2>
          <p>{{ project.problem }}</p>
          <div class="approach-list">
            <div
              v-for="(step, index) in project.steps"
              :key="step.title"
              class="approach-item"
            >
              <span class="approach-number">{{
                String(index + 1).padStart(2, "0")
              }}</span>
              <div>
                <h3>{{ step.title }}</h3>
                <p>{{ step.body }}</p>
              </div>
            </div>
          </div>
        </section>
        <section id="results" class="detail-section">
          <span class="detail-eyebrow">RESULTS</span>
          <h2>결과와 경험</h2>
          <div class="result-highlight">
            <span>{{ project.metricLabel }}</span
            ><strong>{{ project.metric }}</strong>
          </div>
          <p>{{ project.result }}</p>
        </section>
        <section id="materials" class="detail-section materials-section">
          <span class="detail-eyebrow">PROJECT NOTES</span>
          <h2>이어서 정리할 자료</h2>
          <p>실험 과정과 결과를 더 자세히 보여줄 자료가 추가될 공간입니다.</p>
          <div class="materials-list">
            <div v-for="note in project.notes" :key="note">
              <span class="material-icon" aria-hidden="true">+</span
              ><span>{{ note }}</span
              ><span class="planned-label">정리 예정</span>
            </div>
          </div>
        </section>
      </div>
      <aside class="project-sidebar">
        <div class="sidebar-card">
          <span class="sidebar-eyebrow">AT A GLANCE</span>
          <h2>이 프로젝트에서는</h2>
          <dl>
            <dt>프로젝트</dt>
            <dd>{{ project.service }}</dd>
            <dt>분야</dt>
            <dd>{{ project.category }}</dd>
            <dt>담당 작업</dt>
            <dd>{{ project.role }}</dd>
          </dl>
          <div class="sidebar-metric">
            <span>{{ project.metricLabel }}</span
            ><strong>{{ project.metric }}</strong>
          </div>
        </div>
        <p class="sidebar-note">
          문제 정의부터 실험과 개선까지,<br />직접 수행한 경험을 정리했습니다.
        </p>
      </aside>
    </div>
    <RouterLink :to="`/projects/${nextProject.id}`" class="next-project"
      ><div>
        <span>다음 프로젝트</span>
        <h2>{{ nextProject.title }}</h2>
        <p>{{ nextProject.subtitle }}</p>
      </div>
      <span class="next-symbol" aria-hidden="true">+</span></RouterLink
    >
  </article>
</template>
