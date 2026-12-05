<script setup lang="ts">
import { computed, ref } from "vue";
import {
  experiences,
  interpretSearch,
  searchExperiences,
} from "../../lib/search";
import type { SearchConditions } from "../../lib/search";

const presets = [
  "서울에서 주말에 무료로 할 수 있는 요가나 클라이밍",
  "아이와 실내에서 무료로 할 수 있는 체험",
  "카드 등록 없이 온라인 코딩 체험",
];
const input = ref(presets[0]!);
const conditions = ref<SearchConditions>(
  interpretSearch(input.value).constraints,
);
const error = ref("");
const results = computed(() => searchExperiences(conditions.value));
const usePrevious = ref(false);
function search() {
  const interpreted = interpretSearch(
    input.value,
    usePrevious.value ? conditions.value : {},
  );
  error.value = interpreted.error;
  if (!error.value) conditions.value = interpreted.constraints;
}
function selectPreset(preset: string) {
  input.value = preset;
  usePrevious.value = false;
  search();
}
function reset() {
  conditions.value = {};
  input.value = "";
  error.value = "";
  usePrevious.value = false;
}
</script>

<template>
  <div class="search-demo">
    <form class="demo-query-form" @submit.prevent="search">
      <label for="experience-query">어떤 체험을 찾고 있나요?</label>
      <div class="query-input-row">
        <input
          id="experience-query"
          v-model="input"
          maxlength="300"
          placeholder="서울에서 무료로 할 수 있는 클라이밍"
          required
        /><button class="button button-green" type="submit">검색</button>
      </div>
      <div class="query-options">
        <label class="check-label"
          ><input v-model="usePrevious" type="checkbox" />이전 조건에 이어서
          검색</label
        ><button type="button" class="text-button" @click="reset">
          초기화
        </button>
      </div>
    </form>
    <div class="preset-row" aria-label="검색 예제">
      <button
        v-for="preset in presets"
        :key="preset"
        type="button"
        @click="selectPreset(preset)"
      >
        {{ preset }}
      </button>
    </div>
    <p v-if="error" class="demo-message" role="alert">
      {{ error }} 이전 검색 결과를 유지합니다.
    </p>
    <div class="demo-split search-split">
      <section class="demo-surface">
        <div class="surface-title">
          <h3>검색 조건</h3>
        </div>
        <pre class="code-output" aria-live="polite">{{
          JSON.stringify(conditions, null, 2)
        }}</pre>
      </section>
      <section class="demo-surface">
        <div class="surface-title">
          <h3>
            검색 결과 <span class="inline-count">{{ results.length }}</span>
          </h3>
          <span>예시 {{ experiences.length }}개 중</span>
        </div>
        <div class="experience-results" aria-live="polite">
          <div v-for="item in results" :key="item.id" class="experience-result">
            <span class="activity-square">{{ item.activity.slice(0, 1) }}</span>
            <div>
              <h4>{{ item.title }}</h4>
              <p>
                {{ item.mode === "online" ? "온라인" : item.region }} ·
                {{ item.weekend ? "주말 가능" : "평일" }} ·
                {{ item.indoor ? "실내" : "야외" }}
              </p>
            </div>
            <strong>{{
              item.cost === 0 ? "무료" : `${item.cost.toLocaleString()}원`
            }}</strong>
          </div>
          <p v-if="!results.length" class="demo-empty">
            모든 조건을 만족하는 예시가 없습니다. 조건을 줄여 보세요.
          </p>
        </div>
      </section>
    </div>
  </div>
</template>
