<script setup lang="ts">
// 부모가 가진 검색어를 props로 받아 input에 표시합니다.
defineProps<{
  searchQuery: string
}>()

// 입력값은 자식이 직접 바꾸지 않고 update-search 이벤트로 부모에게 전달합니다.
const emit = defineEmits<{
  'update-search': [newSearchQuery: string]
}>()

// 브라우저의 input 이벤트에서 현재 문자열만 꺼내 부모에게 올려보냅니다.
const handleInput = (event: Event) => {
  emit('update-search', (event.target as HTMLInputElement).value)
}
</script>

<template>
  <div class="search-bar">
    <span class="search-icon" aria-hidden="true"></span>
    <input
      type="search"
      :value="searchQuery"
      placeholder="도시 검색"
      aria-label="도시 이름 검색"
      autocomplete="off"
      @input="handleInput"
    />
    <button
      v-if="searchQuery"
      type="button"
      class="clear-button"
      aria-label="검색어 지우기"
      @click="emit('update-search', '')"
    >
      ×
    </button>
  </div>
</template>

<style scoped>
.search-bar {
  position: relative;
  display: flex;
  align-items: center;
  min-height: 48px;
}

.search-icon {
  position: absolute;
  left: 17px;
  width: 15px;
  height: 15px;
  border: 1.8px solid rgb(255 255 255 / 72%);
  border-radius: 50%;
  pointer-events: none;
}

.search-icon::after {
  position: absolute;
  right: -5px;
  bottom: -3px;
  width: 7px;
  height: 1.8px;
  border-radius: 2px;
  background: rgb(255 255 255 / 72%);
  content: '';
  transform: rotate(45deg);
}

input {
  width: 100%;
  min-width: 0;
  padding: 13px 46px 13px 46px;
  border: 0;
  background: transparent;
  color: #fff;
  font: inherit;
  font-size: 16px;
  outline: none;
}

input::placeholder {
  color: rgb(255 255 255 / 58%);
}

input::-webkit-search-cancel-button {
  display: none;
}

.clear-button {
  position: absolute;
  right: 12px;
  display: grid;
  width: 25px;
  height: 25px;
  padding: 0 0 2px;
  place-items: center;
  border: 0;
  border-radius: 50%;
  background: rgb(255 255 255 / 18%);
  color: rgb(255 255 255 / 78%);
  font: inherit;
  font-size: 20px;
  line-height: 1;
  cursor: pointer;
}

.clear-button:focus-visible,
input:focus-visible {
  outline: 2px solid rgb(255 255 255 / 80%);
  outline-offset: -3px;
}
</style>
