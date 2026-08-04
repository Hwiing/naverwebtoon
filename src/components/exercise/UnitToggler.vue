<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { computed } from 'vue'
import { useConfigStore } from '../../stores/configStore'

const configStore = useConfigStore()
const { unit } = storeToRefs(configStore)

const toggleLabel = computed(() => {
  return unit.value === 'celsius' ? '화씨 단위로 변경' : '섭씨 단위로 변경'
})
</script>

<template>
  <button
    type="button"
    class="unit-toggler"
    :aria-label="toggleLabel"
    :title="toggleLabel"
    @click="configStore.toggleUnit"
  >
    <span :class="{ active: unit === 'celsius' }">°C</span>
    <span :class="{ active: unit === 'fahrenheit' }">°F</span>
  </button>
</template>

<style scoped>
.unit-toggler {
  display: grid;
  grid-template-columns: repeat(2, 30px);
  gap: 2px;
  padding: 3px;
  border: 1px solid rgb(255 255 255 / 13%);
  border-radius: 11px;
  background: rgb(255 255 255 / 6%);
  color: rgb(255 255 255 / 52%);
  font: inherit;
  font-size: 11px;
  cursor: pointer;
}

.unit-toggler span {
  padding: 5px 4px;
  border-radius: 8px;
  transition:
    color 0.2s,
    background-color 0.2s;
}

.unit-toggler span.active {
  background: rgb(255 255 255 / 17%);
  color: #fff;
  box-shadow: 0 2px 8px rgb(0 7 18 / 15%);
}

.unit-toggler:hover,
.unit-toggler:focus-visible {
  border-color: rgb(255 255 255 / 28%);
  outline: none;
}

@media (max-width: 430px) {
  .unit-toggler {
    grid-template-columns: repeat(2, 25px);
  }
}
</style>
