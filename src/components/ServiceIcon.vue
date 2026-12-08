<script setup lang="ts">
defineProps<{ kind: string; outline?: boolean }>();
</script>

<template>
  <svg
    v-if="outline"
    class="service-icon service-icon-outline"
    viewBox="0 0 32 32"
    fill="none"
    aria-hidden="true"
  >
    <g v-if="kind === 'dongne'">
      <path d="M5 5h22v16H15l-7 6v-6H5z" />
      <path d="M10 11h12M10 16h8" />
    </g>
    <g v-else-if="kind === 'nonhee'">
      <path d="M6 3h13l7 7v19H6zM19 3v8h7" />
      <path d="m11 22 3 3 7-8M11 15h4" />
    </g>
    <g v-else-if="kind === 'evidence'">
      <ellipse cx="16" cy="7" rx="11" ry="4" />
      <path
        d="M5 7v9c0 2.2 5 4 11 4s11-1.8 11-4V7M5 16v9c0 2.2 5 4 11 4s11-1.8 11-4v-9"
      />
    </g>
    <g v-else>
      <path d="m16 2 12 7v14l-12 7-12-7V9zM4 9l12 7 12-7M16 16v14" />
      <path d="m10 6 12 7" />
    </g>
  </svg>
  <svg
    v-else
    class="service-icon service-icon-color"
    viewBox="0 0 72 72"
    fill="none"
    aria-hidden="true"
  >
    <g v-if="kind === 'featured'">
      <path
        d="m36 3 9 21 23 3-17 16 5 23-20-12-20 12 5-23L4 27l23-3z"
        fill="#00c2c7"
      />
      <path d="M36 3v51l20 12-5-23 17-16-23-3z" fill="#00aebd" opacity=".5" />
    </g>
    <g v-else-if="kind === 'dongne'">
      <path
        d="M33 5C18 5 9 16 9 30c0 9 4 16 12 21v15h27V48h11l-5-14C54 17 46 5 33 5Z"
        fill="#15a7f5"
      />
      <path
        d="M33 5v61h15V48h11l-5-14C54 17 46 5 33 5Z"
        fill="#1285ef"
        opacity=".4"
      />
      <path
        d="M22 22h17m-17 9h11m-11 9h17"
        stroke="white"
        stroke-width="2.8"
        stroke-linecap="round"
      />
      <circle cx="42" cy="22" r="3.6" fill="#a8f4ef" />
      <circle cx="36" cy="31" r="3.6" fill="white" />
      <circle cx="42" cy="40" r="3.6" fill="#a8f4ef" />
    </g>
    <g v-else-if="kind === 'nonhee'">
      <path d="M13 10h32l14 14v39H13z" fill="#747af1" />
      <path d="M45 10v14h14" fill="#bbbfff" />
      <path d="M20 18h15M20 25h15" stroke="#fff" stroke-width="2.4" />
      <rect x="22" y="33" width="39" height="29" rx="5" fill="#e9edff" />
      <path
        d="m28 54 9-10 7 7 5-5 7 8"
        stroke="#5369d6"
        stroke-width="3"
        stroke-linejoin="round"
      />
      <circle cx="51" cy="40" r="3" fill="#12c5c9" />
    </g>
    <g v-else-if="kind === 'evidence'">
      <path d="M12 18h48v36c0 7-48 7-48 0z" fill="#ff8b71" />
      <ellipse cx="36" cy="54" rx="24" ry="10" fill="#ff9677" />
      <path d="M12 30c0 12 48 12 48 0v12c0 12-48 12-48 0z" fill="#ff715e" />
      <ellipse cx="36" cy="18" rx="24" ry="10" fill="#ffab8b" />
    </g>
    <g v-else>
      <path d="m36 4 28 16v32L36 68 8 52V20z" fill="#dfe7ee" />
      <path d="m36 4 28 16-28 16L8 20z" fill="#b8d0e6" />
      <path d="M36 36v32L8 52V20z" fill="#a8bdcf" />
      <path d="m36 19 16 9-16 10-16-10z" fill="#5fa8db" />
      <path d="m20 28 16 10v19l-16-9z" fill="#168bce" />
      <path d="m52 28-16 10v19l16-9z" fill="#006eb7" />
    </g>
  </svg>
</template>

<style scoped>
.service-icon {
  display: block;
  width: 64px;
  height: 64px;
  flex-shrink: 0;
}
.service-icon-outline {
  width: 34px;
  height: 34px;
  stroke: currentColor;
  stroke-width: 1.8;
  stroke-linecap: round;
  stroke-linejoin: round;
}
</style>
