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
const skills = [
  {
    label: "문제에서 출발하는",
    title: "데이터 설계",
    text: "검색 의도, 읽기 순서, 문서의 맥락을 학습 가능한 데이터로 만듭니다.",
    link: "evidence",
    index: "01",
  },
  {
    label: "실험으로 좁혀가는",
    title: "모델 학습",
    text: "직접 사전학습부터 LoRA 파인튜닝까지, 문제에 맞는 접근을 실험합니다.",
    link: "nonhee",
    index: "02",
  },
  {
    label: "결과를 다시 살피는",
    title: "평가와 개선",
    text: "CER과 Recall을 통해 오류를 들여다보고 다음 실험의 방향을 찾습니다.",
    link: "vessel",
    index: "03",
  },
];

function resetFilters() {
  activeFilter.value = "전체";
}
</script>

<template>
  <div class="home-page page-width">
    <div class="page-intro">
      <p>
        <span class="green-square"></span> 데이터에서 시작해, 서비스로 이어지는
        이야기
      </p>
      <span>AI & MACHINE LEARNING</span>
    </div>
    <section class="projects-section" aria-labelledby="projects-title">
      <div class="section-toolbar">
        <div class="section-heading">
          <h1 id="projects-title">
            {{ query ? "프로젝트 검색" : "프로젝트 전체보기" }}
          </h1>
          <span class="count-badge">{{ visibleProjects.length }}</span>
        </div>
        <span class="section-aside">각기 다른 문제, 네 가지 접근</span>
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
        <span class="sort-label">프로젝트 순</span>
      </div>
      <div v-if="query" class="search-context">
        <span>“{{ query }}” 검색 결과</span
        ><RouterLink to="/" @click="resetFilters">검색 초기화 ×</RouterLink>
      </div>
      <div v-if="visibleProjects.length" class="project-grid">
        <ProjectCard
          v-for="project in visibleProjects"
          :key="project.id"
          :project="project"
        />
      </div>
      <div v-else class="empty-state">
        <span class="empty-symbol">?</span>
        <h2>검색 결과가 없습니다</h2>
        <p>모델, OCR, LightGBM 등 다른 키워드로 검색해 보세요.</p>
        <RouterLink to="/" class="button button-outline" @click="resetFilters"
          >전체 프로젝트 보기</RouterLink
        >
      </div>
    </section>

    <section class="intro-banner" aria-labelledby="intro-title">
      <div class="banner-copy">
        <span class="banner-eyebrow">BEHIND THE PROJECTS</span>
        <h2 id="intro-title">
          모델을 학습하고,<br class="mobile-break" />
          문제의 맥락을 읽습니다.
        </h2>
        <p>
          작은 언어모델부터 검색과 랭킹까지, 직접 부딪히며 쌓아온 경험입니다.
        </p>
      </div>
      <div class="banner-graphic" aria-hidden="true">
        <span class="graphic-ring ring-a"></span
        ><span class="graphic-ring ring-b"></span
        ><span class="graphic-ring ring-c"></span
        ><span class="graphic-core">H.</span><i class="graphic-dot dot-a"></i
        ><i class="graphic-dot dot-b"></i>
      </div>
      <a
        href="https://github.com/Hwiing"
        class="banner-link"
        target="_blank"
        rel="noopener noreferrer"
        >GitHub에서<br />더 보기 <span>↗</span></a
      >
    </section>

    <section class="skills-section" aria-labelledby="skills-title">
      <div class="section-toolbar">
        <div class="section-heading">
          <h2 id="skills-title">프로젝트를 관통하는 역량</h2>
        </div>
        <span class="section-aside">HOW I WORK</span>
      </div>
      <div class="skills-grid">
        <RouterLink
          v-for="skill in skills"
          :key="skill.title"
          :to="`/projects/${skill.link}`"
          class="skill-item"
          ><span class="skill-index">{{ skill.index }}</span>
          <div>
            <p class="skill-label">{{ skill.label }}</p>
            <h3>{{ skill.title }}</h3>
            <p class="skill-description">{{ skill.text }}</p>
          </div>
          <span class="skill-plus" aria-hidden="true">+</span></RouterLink
        >
      </div>
    </section>
    <div class="home-note">
      <span class="note-label">안내</span>
      <p>
        프로젝트 표지를 선택하면 문제 정의부터 접근 과정, 결과까지 살펴볼 수
        있습니다.
      </p>
      <span class="note-end">4 PROJECTS · 5 PAGES</span>
    </div>
  </div>
</template>
