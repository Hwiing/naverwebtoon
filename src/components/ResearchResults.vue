<script setup lang="ts">
import { computed, ref } from "vue";
import type { ProjectResearch } from "../data/research";

const props = defineProps<{ research: ProjectResearch }>();
const activeIndex = ref(0);
const study = computed(() => props.research.studies[activeIndex.value]!);
const largestValue = computed(() =>
  Math.max(...(study.value.bars ?? []).map((bar) => bar.value), 0.0001),
);
</script>

<template>
  <section id="results" class="research-section">
    <h2>실험 결과</h2>
    <div class="research-metrics">
      <div v-for="metric in research.metrics" :key="metric.label">
        <strong>{{ metric.value }}</strong><span>{{ metric.label }}</span>
      </div>
    </div>
    <div class="study-tabs" aria-label="실험 기록 선택">
      <button
        v-for="(item, index) in research.studies"
        :key="item.title"
        type="button"
        :class="{ active: activeIndex === index }"
        :aria-pressed="activeIndex === index"
        @click="activeIndex = index"
      >
        {{ item.title }}
      </button>
    </div>
    <p class="study-condition">{{ study.condition }}</p>
    <div class="study-content" :class="{ 'with-chart': study.bars }">
      <div
        v-if="study.bars"
        class="experiment-chart"
        role="img"
        :aria-label="
          study.bars.map((bar) => `${bar.label}: ${bar.display}`).join(', ')
        "
      >
        <div v-for="bar in study.bars" :key="bar.label" class="chart-row">
          <span>{{ bar.label }}</span>
          <div class="bar-track">
            <i :style="{ width: `${(bar.value / largestValue) * 100}%` }"></i>
          </div>
          <strong>{{ bar.display }}</strong>
        </div>
      </div>
      <div class="demo-table-wrap">
        <table class="demo-table research-table">
          <thead>
            <tr>
              <th v-for="heading in study.headers" :key="heading" scope="col">
                {{ heading }}
              </th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(row, index) in study.rows" :key="index">
              <td v-for="(cell, cellIndex) in row" :key="cellIndex">
                {{ cell }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
    <div class="study-footnote">
      <p>{{ study.note }}</p>
      <a
        :href="`${research.repository}/blob/${research.revision}/${study.source}`"
        target="_blank"
        rel="noopener noreferrer"
        >실험 기록</a
      >
    </div>
  </section>
</template>
