<script setup lang="ts">
import { computed, ref } from "vue";
import { phonetic, rankVessels, romanize } from "../../lib/vessel";

const name = ref("블루 오션");
const tonnage = ref<number | string>(18000);
const usePhonetic = ref(true);
const weight = ref(68);
const validation = computed(() =>
  !name.value.trim()
    ? "선박명을 입력해 주세요."
    : name.value.length > 80
      ? "선박명은 80자 이내로 입력해 주세요."
      : tonnage.value !== "" &&
          (!Number.isFinite(Number(tonnage.value)) ||
            Number(tonnage.value) <= 0)
        ? "톤수는 양수로 입력하거나 비워 주세요."
        : "",
);
const results = computed(() =>
  validation.value
    ? []
    : rankVessels(
        name.value,
        tonnage.value === "" ? null : Number(tonnage.value),
        usePhonetic.value,
        weight.value / 100,
      ),
);
const examples = [
  { name: "블루 오션", tonnage: 18000 },
  { name: "그린 호라이즌", tonnage: 42600 },
  { name: "퍼시픽 드림", tonnage: 26700 },
];
</script>

<template>
  <div class="vessel-demo">
    <div class="vessel-controls">
      <div class="input-field">
        <label for="vessel-name">입출항 기록의 선박명</label
        ><input id="vessel-name" v-model="name" maxlength="80" />
      </div>
      <div class="input-field">
        <label for="vessel-tonnage">총톤수 <span>선택</span></label
        ><input
          id="vessel-tonnage"
          v-model="tonnage"
          type="number"
          min="1"
          max="9999999"
          placeholder="미상"
        />
      </div>
      <label class="check-label phonetic-check"
        ><input v-model="usePhonetic" type="checkbox" />음차 유사도 사용</label
      >
    </div>
    <div class="preset-row">
      <button
        v-for="example in examples"
        :key="example.name"
        type="button"
        @click="
          name = example.name;
          tonnage = example.tonnage;
        "
      >
        {{ example.name }}
      </button>
    </div>
    <p v-if="validation" class="demo-message" role="alert">{{ validation }}</p>
    <div class="matching-controls">
      <div class="phonetic-path">
        <span>{{ name || "선박명" }}</span><span class="path-divider">/</span
        ><code>{{ romanize(name) || "—" }}</code
        ><span class="path-divider">/</span
        ><code>{{ phonetic(name) || "—" }}</code>
      </div>
      <label class="weight-control" for="name-weight"
        >이름 가중치 <b>{{ weight }}%</b
        ><input
          id="name-weight"
          v-model.number="weight"
          type="range"
          min="0"
          max="100"
          step="1"
          :disabled="!usePhonetic && /[가-힣]/.test(name)"
      /></label>
    </div>
    <div class="demo-table-wrap">
      <table class="demo-table vessel-table">
        <thead>
          <tr>
            <th scope="col">후보 선박</th>
            <th scope="col">총톤수</th>
            <th scope="col">이름 유사도</th>
            <th scope="col">톤수 유사도</th>
            <th scope="col">종합 점수</th>
          </tr>
        </thead>
        <tbody aria-live="polite">
          <tr
            v-for="(item, index) in results.slice(0, 5)"
            :key="item.id"
            :class="{ 'best-match': index === 0 }"
          >
            <th scope="row">
              <span class="vessel-rank">{{ index + 1 }}</span><span
                >{{ item.name
                }}<small>{{ item.flag }} · {{ item.type }}</small></span
              >
            </th>
            <td data-label="총톤수">{{ item.tonnage.toLocaleString() }}</td>
            <td data-label="이름 유사도">
              <div class="similarity-track">
                <span :style="{ width: `${item.nameScore * 100}%` }"></span>
              </div>
              {{ item.nameScore.toFixed(3) }}
            </td>
            <td data-label="톤수 유사도">{{ item.tonnageScore.toFixed(3) }}</td>
            <td data-label="종합 점수">
              <strong>{{ item.score.toFixed(4) }}</strong>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <p class="calculation-note">
      이름·톤수 점수는 매칭 함수의 값이며 정답 확률이 아닙니다. 한글 문자 비교
      모드의 이름 가중치는 원 코드처럼 15%로 고정합니다.
    </p>
  </div>
</template>
