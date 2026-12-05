<script setup lang="ts">
import { computed, ref } from "vue";
import {
  evidenceCases,
  evidenceDocument,
  evidenceFields,
  evidencePayload,
  findEvidence,
} from "../../lib/evidence";
import type { EvidenceField } from "../../lib/evidence";

const query = ref("누구나 전 상품 50% 할인");
const activeId = ref(evidenceCases[0]!.id);
const selected = ref<EvidenceField[]>(["claim", "context", "reason"]);
const error = ref("");
const payloadMode = ref<"structured" | "original">("structured");
const item = computed(() =>
  evidenceCases.find((record) => record.id === activeId.value)!,
);
const raw = computed(() => evidenceDocument(item.value));
const structured = computed(() => evidencePayload(item.value, selected.value));
const payload = computed(() =>
  payloadMode.value === "structured" ? structured.value : raw.value,
);
const originalLength = computed(() => Array.from(raw.value).length);
const selectedLength = computed(() => Array.from(payload.value).length);
const reduction = computed(
  () => (1 - selectedLength.value / originalLength.value) * 100,
);
function search() {
  const match = findEvidence(query.value)[0];
  if (match) {
    activeId.value = match.item.id;
    error.value = "";
  } else
    error.value =
      "연결되는 합성 사건이 없습니다. 할인·친환경·보습 관련 문구로 검색해 보세요.";
}
function toggle(field: EvidenceField) {
  selected.value = selected.value.includes(field)
    ? selected.value.filter((key) => key !== field)
    : [...selected.value, field];
}
function selectCase(id: string) {
  activeId.value = id;
  query.value = item.value.fields.claim;
  error.value = "";
}
</script>

<template>
  <div class="evidence-demo">
    <form class="demo-query-form" @submit.prevent="search">
      <label for="claim-query">검토할 광고 문구</label>
      <div class="query-input-row">
        <input
          id="claim-query"
          v-model="query"
          maxlength="300"
          required
        /><button class="button button-green" type="submit">근거 찾기</button>
      </div>
    </form>
    <div class="preset-row">
      <button
        v-for="record in evidenceCases"
        :key="record.id"
        type="button"
        :class="{ chosen: activeId === record.id }"
        @click="selectCase(record.id)"
      >
        {{ record.title }}
      </button>
    </div>
    <p v-if="error" role="alert" class="demo-message">{{ error }}</p>
    <div class="demo-split evidence-split">
      <section class="demo-surface">
        <div class="surface-title">
          <h3>사건 원문</h3>
          <span>{{ item.id }}</span>
        </div>
        <div class="evidence-document">
          <h4>{{ item.title }}</h4>
          <p
            v-for="field in evidenceFields"
            :key="field.key"
            :class="{ 'field-selected': selected.includes(field.key) }"
          >
            <b>{{ field.label }}</b>{{ item.fields[field.key] }}
          </p>
        </div>
      </section>
      <section class="demo-surface">
        <div class="surface-title">
          <h3>전달할 근거</h3>
          <span>{{ selected.length }} / 6개 필드</span>
        </div>
        <div class="field-picker" aria-label="전달할 필드 선택">
          <button
            v-for="field in evidenceFields"
            :key="field.key"
            type="button"
            :aria-pressed="selected.includes(field.key)"
            :class="{ chosen: selected.includes(field.key) }"
            @click="toggle(field.key)"
          >
            {{ field.label }}
          </button>
        </div>
        <div class="payload-tabs" aria-label="입력 형태">
          <button
            type="button"
            :class="{ active: payloadMode === 'structured' }"
            :aria-pressed="payloadMode === 'structured'"
            @click="payloadMode = 'structured'"
          >
            구조화</button
          ><button
            type="button"
            :class="{ active: payloadMode === 'original' }"
            :aria-pressed="payloadMode === 'original'"
            @click="payloadMode = 'original'"
          >
            원문 전체
          </button>
        </div>
        <pre class="code-output evidence-payload" aria-live="polite">{{
          payload
        }}</pre>
      </section>
    </div>
    <div class="payload-metrics" aria-live="polite">
      <div>
        <span>원문</span><strong>{{ originalLength }}<small>자</small></strong>
      </div>
      <span class="metric-separator">/</span>
      <div>
        <span>선택한 입력</span
        ><strong>{{ selectedLength }}<small>자</small></strong>
      </div>
      <div class="payload-reduction">
        <span>이 예제의 입력 문자</span
        ><strong
          >{{ Math.abs(reduction).toFixed(1) }}%
          {{ reduction >= 0 ? "감소" : "증가" }}</strong
        >
      </div>
    </div>
  </div>
</template>
