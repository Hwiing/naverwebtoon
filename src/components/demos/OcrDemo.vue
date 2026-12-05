<script setup lang="ts">
import { computed, ref } from "vue";
import { characterErrorRate } from "../../lib/cer";

const original =
  "나는 오늘 친구와 숲에 갔다.\n작은 나무에도 새로운 잎이 자랐다.\n우리도 함께 조금씩 자라고 있다.";
const examples = [
  {
    label: "받침 혼동",
    text: "나는 오늘 친구와 숩에 갔다.\n작은 나무에도 새로운 입이 자랐다.\n우리도 함께 조금씩 자라고 있다.",
  },
  {
    label: "행 누락",
    text: "나는 오늘 친구와 숲에 갔다.\n우리도 함께 조금씩 자라고 있다.",
  },
  { label: "과잉 출력", text: `${original}\n${original}` },
];
const reference = ref(original);
const prediction = ref(examples[0]!.text);
const ignoreSpaces = ref(false);
const comparison = computed(() =>
  characterErrorRate(reference.value, prediction.value, ignoreSpaces.value),
);
const selectedExample = ref(examples[0]!.label);
function selectExample(index: number) {
  reference.value = original;
  prediction.value = examples[index]!.text;
  selectedExample.value = examples[index]!.label;
}
</script>

<template>
  <div class="ocr-demo">
    <div class="demo-split ocr-split">
      <div class="manuscript-view">
        <div class="manuscript-sheet" aria-label="가상 손글씨 원고">
          <span class="manuscript-title">숲에서 보낸 하루</span
          ><svg
            viewBox="0 0 440 210"
            role="img"
            aria-label="나는 오늘 친구와 숲에 갔다. 작은 나무에도 새로운 잎이 자랐다. 우리도 함께 조금씩 자라고 있다."
          >
            <defs>
              <pattern
                id="notebook-lines"
                width="440"
                height="43"
                patternUnits="userSpaceOnUse"
              >
                <path d="M0 42.5H440" stroke="#d9dccc" stroke-width="1" />
              </pattern>
            </defs>
            <rect width="440" height="210" fill="url(#notebook-lines)" />
            <g
              fill="#584d37"
              font-family="MaruBuri, serif"
              font-size="21"
              font-style="italic"
            >
              <text x="12" y="34" transform="rotate(-1 12 34)">
                나는 오늘 친구와 숲에 갔다.
              </text>
              <text x="12" y="78" transform="rotate(.5 12 78)">
                작은 나무에도 새로운 잎이 자랐다.
              </text>
              <text x="12" y="121" transform="rotate(-.6 12 121)">
                우리도 함께 조금씩 자라고 있다.
              </text>
            </g></svg
          ><span class="manuscript-caption">체험용으로 만든 원고</span>
        </div>
      </div>
      <div class="ocr-editor">
        <div class="surface-title">
          <h3>비교 전사</h3>
          <button
            type="button"
            class="text-button"
            @click="
              prediction = reference;
              selectedExample = '';
            "
          >
            기준과 일치
          </button>
        </div>
        <textarea
          id="ocr-prediction"
          v-model="prediction"
          aria-label="비교 전사"
          maxlength="800"
          rows="6"
          @input="selectedExample = ''"
        ></textarea>
        <div class="preset-row">
          <button
            v-for="(example, index) in examples"
            :key="example.label"
            type="button"
            :class="{ chosen: selectedExample === example.label }"
            @click="selectExample(index)"
          >
            {{ example.label }}
          </button>
        </div>
        <label class="check-label"
          ><input v-model="ignoreSpaces" type="checkbox" />공백 제외</label
        >
      </div>
    </div>
    <div class="cer-dashboard" aria-live="polite">
      <div class="cer-primary">
        <span>문자 오류율 CER</span
        ><strong>{{
          comparison.rate === null ? "—" : `${comparison.rate.toFixed(2)}%`
        }}</strong>
      </div>
      <div>
        <span>치환</span><strong>{{ comparison.substitutions }}</strong>
      </div>
      <div>
        <span>삭제</span><strong>{{ comparison.deletions }}</strong>
      </div>
      <div>
        <span>삽입</span><strong>{{ comparison.insertions }}</strong>
      </div>
      <div>
        <span>기준 문자</span><strong>{{ comparison.characters }}</strong>
      </div>
    </div>
    <div class="transcript-diff">
      <div class="surface-title">
        <h3>문자별 비교</h3>
        <div class="diff-legend">
          <span class="legend-sub">치환</span
          ><span class="legend-del">삭제</span
          ><span class="legend-ins">삽입</span>
        </div>
      </div>
      <p aria-label="비교 전사와 기준 전사의 차이">
        <template v-for="(edit, index) in comparison.edits" :key="index"
          ><span v-if="edit.kind === 'equal'">{{ edit.prediction }}</span
          ><mark
            v-else
            :class="`diff-${edit.kind}`"
            :title="
              edit.kind === 'substitute'
                ? `${edit.reference} → ${edit.prediction}`
                : edit.kind === 'delete'
                  ? `${edit.reference} 누락`
                  : `${edit.prediction} 삽입`
            "
            >{{
              edit.kind === "delete" ? edit.reference : edit.prediction
            }}</mark
          ></template
        >
      </p>
      <span class="calculation-note"
        >CER = (치환 + 삭제 + 삽입) ÷ 기준 문자 수. 과잉 출력 시 100%를 넘을 수
        있습니다.</span
      >
    </div>
    <details class="reference-editor">
      <summary>기준 전사 수정</summary>
      <label class="sr-only" for="ocr-reference">기준 전사</label
      ><textarea
        id="ocr-reference"
        v-model="reference"
        maxlength="800"
        rows="4"
      ></textarea>
    </details>
  </div>
</template>
