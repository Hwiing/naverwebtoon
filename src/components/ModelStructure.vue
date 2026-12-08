<script setup lang="ts">
import type { ModelStructure } from "../data/modelStructures";
defineProps<{ model: ModelStructure }>();
</script>

<template>
  <figure class="model-figure" :aria-label="`${model.name} 모델 구조`">
    <figcaption class="model-caption"><h3>모델 구조</h3></figcaption>
    <div class="model-pipeline">
      <div class="model-boundary model-input">
        <span class="model-port">입력</span>
        <h4>{{ model.input.title }}</h4>
        <p>{{ model.input.description }}</p>
        <div v-if="model.input.example" class="model-example">
          {{ model.input.example }}
        </div>
      </div>
      <svg class="model-connection" viewBox="0 0 28 24" aria-hidden="true">
        <path d="M2 12h23m-7-7 7 7-7 7" />
      </svg>
      <div class="model-core">
        <h4 class="model-name">{{ model.name }}</h4>
        <ol class="model-stages" :style="{ '--stages': model.stages.length }">
          <li
            v-for="stage in model.stages"
            :key="stage.title"
            class="model-stage"
            :class="{ 'model-stage-key': stage.emphasis }"
          >
            <h5>{{ stage.title }}</h5>
            <p>{{ stage.description }}</p>
            <div v-if="stage.parts" class="model-parts">
              <span v-for="part in stage.parts" :key="part">{{ part }}</span>
            </div>
            <span
              v-if="stage.badge"
              class="model-stage-badge"
              :class="{ 'lora-emphasis': stage.badge.startsWith('LoRA') }"
              >{{ stage.badge }}</span
            >
          </li>
        </ol>
      </div>
      <svg class="model-connection" viewBox="0 0 28 24" aria-hidden="true">
        <path d="M2 12h23m-7-7 7 7-7 7" />
      </svg>
      <div class="model-boundary model-output">
        <span class="model-port">출력</span>
        <h4>{{ model.output.title }}</h4>
        <p>{{ model.output.description }}</p>
        <div v-if="model.output.example" class="model-example">
          {{ model.output.example }}
        </div>
      </div>
    </div>
    <dl class="model-details">
      <div v-for="detail in model.details" :key="detail.label">
        <dt>{{ detail.label }}</dt>
        <dd>{{ detail.value }}</dd>
      </div>
    </dl>
  </figure>
</template>

<style scoped>
.model-figure {
  margin: 32px 0 0;
  padding: 28px;
  border: 1px solid #d9d9d9;
  border-radius: 8px;
  background: #fff;
}
.model-caption {
  margin-bottom: 26px;
}
.model-caption h3 {
  font-size: 19px;
  color: #202020;
  line-height: 1.5;
}
.model-pipeline {
  display: grid;
  grid-template-columns:
    minmax(135px, 0.85fr) 24px minmax(0, 3.5fr)
    24px minmax(135px, 0.85fr);
  gap: 10px;
  align-items: center;
}
.model-boundary {
  min-width: 0;
  padding: 18px 15px;
  border: 1px solid #d7d7d7;
  border-radius: 6px;
  background: #fff;
}
.model-output {
  border-color: #bdbdbd;
  background: #fff;
}
.model-port {
  display: block;
  color: #555;
  font-size: 12px;
  font-weight: 700;
  margin-bottom: 13px;
}
.model-boundary h4 {
  margin: 0;
  font-size: 16px;
  line-height: 1.65;
  color: #202020;
  word-break: keep-all;
}
.model-boundary p {
  margin-top: 9px;
  font-size: 13px;
  line-height: 1.9;
  color: #3d3d3d;
  word-break: keep-all;
}
.model-example {
  margin-top: 17px;
  padding-top: 13px;
  border-top: 1px solid #dedede;
  color: #444;
  font-size: 12px;
  line-height: 1.95;
  white-space: pre-line;
  word-break: keep-all;
}
.model-connection {
  width: 24px;
  height: 24px;
  fill: none;
  stroke: #777;
  stroke-width: 1.6;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.model-core {
  border: 1px solid #bdbdbd;
  border-radius: 7px;
  background: #fff;
  padding: 0 16px 19px;
  min-width: 0;
}
.model-name {
  margin: 0 -16px 19px;
  border-radius: 6px 6px 0 0;
  background: #fff;
  color: #202020;
  border-bottom: 1px solid #d7d7d7;
  text-align: center;
  padding: 14px 12px;
  font: 700 15px/1.6 var(--font-body);
  word-break: keep-all;
}
.model-stages {
  list-style: none;
  display: grid;
  grid-template-columns: repeat(var(--stages), minmax(0, 1fr));
  gap: 22px;
  margin: 0;
  padding: 0;
  align-items: stretch;
}
.model-stage {
  position: relative;
  display: flex;
  flex-direction: column;
  padding: 15px 12px;
  border: 1px solid #d7d7d7;
  background: #fff;
  border-radius: 5px;
  min-width: 0;
}
.model-stage:not(:last-child)::after {
  content: "→";
  position: absolute;
  top: calc(50% - 11px);
  right: -19px;
  font:
    19px/22px Arial,
    sans-serif;
  color: #777;
}
.model-stage h5 {
  margin: 0;
  font-size: 14px;
  line-height: 1.65;
  color: #202020;
  overflow-wrap: anywhere;
}
.model-stage p {
  margin-top: 8px;
  color: #3d3d3d;
  font-size: 12px;
  line-height: 1.9;
  word-break: keep-all;
}
.model-parts {
  display: grid;
  gap: 6px;
  margin-top: 13px;
}
.model-parts span {
  padding: 7px 6px;
  border: 1px solid #e0e0e0;
  border-radius: 3px;
  background: #fff;
  color: #444;
  font-size: 11px;
  line-height: 1.65;
  text-align: center;
  overflow-wrap: anywhere;
}
.model-stage-badge {
  display: block;
  margin-top: 14px;
  padding: 5px 7px;
  border-radius: 3px;
  background: #fff;
  color: #444;
  border: 1px solid #dedede;
  font-size: 11px;
  font-weight: 700;
  line-height: 1.7;
  text-align: center;
  word-break: keep-all;
}
.model-details {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 22px;
  margin: 26px 0 0;
  padding-top: 23px;
  border-top: 1px solid #dedede;
}
.model-details dt {
  color: #202020;
  font-size: 13px;
  font-weight: 700;
  line-height: 1.7;
}
.model-details dd {
  margin: 7px 0 0;
  color: #3d3d3d;
  font-size: 12px;
  line-height: 1.95;
  word-break: keep-all;
}
.model-stage-key h5,
.model-stage-badge.lora-emphasis {
  color: var(--accent, #1262c0);
}
@media (max-width: 1050px) {
  .model-pipeline {
    grid-template-columns: 1fr;
    gap: 12px;
  }
  .model-boundary {
    padding: 17px 20px;
  }
  .model-port {
    margin-bottom: 5px;
  }
  .model-example {
    margin-top: 10px;
    padding-top: 9px;
  }
  .model-connection {
    justify-self: center;
    transform: rotate(90deg);
  }
  .model-stage h5 {
    font-size: 15px;
  }
  .model-stage p {
    font-size: 13px;
  }
  .model-parts span {
    font-size: 12px;
  }
}
@media (max-width: 600px) {
  .model-figure {
    padding: 20px 14px;
    margin-top: 25px;
  }
  .model-caption {
    margin-bottom: 20px;
  }
  .model-caption h3 {
    font-size: 18px;
  }
  .model-stages {
    grid-template-columns: 1fr;
    gap: 24px;
  }
  .model-stage {
    padding: 17px 15px;
  }
  .model-stage:not(:last-child)::after {
    content: "↓";
    top: auto;
    bottom: -23px;
    right: calc(50% - 7px);
  }
  .model-stage h5 {
    font-size: 16px;
  }
  .model-stage p {
    font-size: 14px;
  }
  .model-parts span {
    font-size: 13px;
  }
  .model-stage-badge {
    font-size: 12px;
  }
  .model-details {
    grid-template-columns: 1fr;
    gap: 17px;
    margin-top: 22px;
    padding-top: 20px;
  }
  .model-details dd {
    font-size: 13px;
    margin-top: 4px;
  }
}
</style>
