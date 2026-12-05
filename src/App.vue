<script setup lang="ts">
import { ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { projects } from "./data/projects";

const route = useRoute();
const router = useRouter();
const search = ref("");
const baseUrl = import.meta.env.BASE_URL;

watch(
  () => route.query.q,
  (query) => {
    search.value = typeof query === "string" ? query : "";
  },
  { immediate: true },
);

function submitSearch() {
  router.push({
    path: "/",
    query: search.value.trim() ? { q: search.value.trim() } : {},
  });
}

function scrollToTop() {
  window.scrollTo({
    top: 0,
    behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ? "instant"
      : "smooth",
  });
}

function focusMain() {
  document.getElementById("main-content")?.focus();
}
</script>

<template>
  <a class="skip-link" href="#main-content" @click.prevent="focusMain"
    >본문 바로가기</a
  >
  <header class="site-header">
    <div class="header-inner page-width">
      <RouterLink to="/" class="brand" aria-label="Hwiing 포트폴리오 홈"
        ><span class="brand-en">HWIING</span
        ><span class="brand-ko">포트폴리오</span></RouterLink
      >
      <span class="header-caption">AI · ML 프로젝트 모음</span>
      <form class="search-form" role="search" @submit.prevent="submitSearch">
        <label class="sr-only" for="project-search">프로젝트 검색</label>
        <input
          id="project-search"
          v-model="search"
          type="search"
          placeholder="프로젝트, 기술로 검색해 보세요"
          autocomplete="off"
        />
        <button type="submit" aria-label="검색">
          <svg viewBox="0 0 24 24" fill="none">
            <circle cx="10.5" cy="10.5" r="7" />
            <path d="m16 16 5 5" />
          </svg>
        </button>
      </form>
      <a
        class="github-header"
        href="https://github.com/Hwiing"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Hwiing GitHub 새 창에서 열기"
        ><svg viewBox="0 0 24 24" fill="currentColor">
          <path
            d="M12 .8A11.2 11.2 0 0 0 8.46 22.63c.56.1.77-.24.77-.54v-2.1c-3.13.68-3.79-1.33-3.79-1.33-.51-1.3-1.25-1.65-1.25-1.65-1.02-.7.08-.69.08-.69 1.13.08 1.72 1.16 1.72 1.16 1 1.71 2.63 1.22 3.27.93.1-.72.39-1.22.71-1.5-2.5-.28-5.12-1.25-5.12-5.57 0-1.23.44-2.24 1.16-3.03-.12-.28-.5-1.43.11-2.98 0 0 .95-.3 3.08 1.15a10.7 10.7 0 0 1 5.6 0c2.14-1.45 3.08-1.15 3.08-1.15.61 1.55.23 2.7.11 2.98.73.79 1.16 1.8 1.16 3.03 0 4.33-2.63 5.28-5.14 5.56.4.35.76 1.03.76 2.08v3.11c0 .3.2.65.78.54A11.2 11.2 0 0 0 12 .8Z"
          /></svg
        ><span>GitHub</span></a
      >
    </div>
  </header>
  <div class="nav-wrap">
    <nav class="main-nav page-width" aria-label="메인 메뉴">
      <RouterLink
        to="/"
        class="home-tab"
        :class="{ selected: route.name === 'home' }"
        :aria-current="route.name === 'home' ? 'page' : undefined"
        >홈</RouterLink
      >
      <RouterLink
        v-for="project in projects"
        :key="project.id"
        :to="`/projects/${project.id}`"
        :class="{ selected: route.name === project.id }"
        :aria-current="route.name === project.id ? 'page' : undefined"
        >{{ project.shortTitle }}</RouterLink
      >
      <span class="nav-edition">PORTFOLIO <b>2026</b></span>
    </nav>
  </div>
  <main id="main-content" tabindex="-1"><RouterView /></main>
  <footer class="site-footer page-width">
    <div class="footer-top">
      <RouterLink to="/" class="footer-brand"
        >HWIING <span>포트폴리오</span></RouterLink
      ><a
        href="https://github.com/Hwiing/naverwebtoon"
        target="_blank"
        rel="noopener noreferrer"
        >GitHub 저장소</a
      ><button type="button" @click="scrollToTop">맨 위로 ↑</button>
    </div>
    <p>네이버웹툰의 화면 구성에서 영감을 받은 개인 포트폴리오입니다.</p>
    <div class="footer-bottom">
      <span>© 2026 Hwiing. Built with curiosity.</span
      ><a
        :href="`${baseUrl}fonts/OFL.txt`"
        target="_blank"
        rel="noopener noreferrer"
        >글꼴: 네이버 마루부리</a
      >
    </div>
  </footer>
</template>
