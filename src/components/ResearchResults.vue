<script setup lang="ts">
import type { ProjectResearch } from "../data/research";
import type { ModelStructure as ModelStructureData } from "../data/modelStructures";
import ModelStructure from "./ModelStructure.vue";
defineProps<{ research: ProjectResearch; model: ModelStructureData }>();
</script>

<template>
  <section id="results" class="research-section">
    <h2><span class="section-highlight">실험 결과</span></h2>
    <div class="research-metrics">
      <div v-for="metric in research.metrics" :key="metric.label">
        <strong>{{ metric.value }}</strong><span>{{ metric.label }}</span>
      </div>
    </div>
    <ModelStructure :model="model" />
  </section>
</template>
