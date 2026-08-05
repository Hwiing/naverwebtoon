<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  ElButton,
  ElCard,
  ElDivider,
  ElMessage,
  ElRadioButton,
  ElRadioGroup,
  ElTag,
} from 'element-plus'
import mountainVideo from '../assets/maple.mp4'

type BillingCycle = 'monthly' | 'yearly'
type PlanId = 'daily' | 'weekly' | 'pro'

// 구독 상품 하나가 반드시 가져야 하는 데이터 구조입니다.
interface NewsletterPlan {
  id: PlanId
  name: string
  description: string
  monthlyPrice: number
  icon: string
  badge?: string
  features: string[]
}

const billingCycle = ref<BillingCycle>('monthly')
const selectedPlanId = ref<PlanId>('weekly')
// 실제 <video> DOM에 접근해 재생 속도를 바꾸기 위한 템플릿 ref입니다.
const backgroundVideo = ref<HTMLVideoElement | null>(null)

const slowDownVideo = () => {
  if (backgroundVideo.value) {
    // defaultPlaybackRate는 이후 재생에도 속도를 유지하고,
    // playbackRate는 현재 재생 중인 영상에 즉시 적용합니다.
    backgroundVideo.value.defaultPlaybackRate = 0.5
    backgroundVideo.value.playbackRate = 0.5
  }
}

// 서버가 없는 현재 단계에서는 상품 목록을 목업 데이터로 관리합니다.
const plans: NewsletterPlan[] = [
  {
    id: 'daily',
    name: '데일리 브리프',
    description: '매일 아침 필요한 날씨만 짧고 선명하게',
    monthlyPrice: 3900,
    icon: '☀️',
    features: ['매일 오전 7시 발송', '관심 지역 1곳', '오늘의 옷차림 제안', '주요 기상 특보'],
  },
  {
    id: 'weekly',
    name: '위클리 플래너',
    description: '한 주의 일정과 날씨를 미리 준비하는 방법',
    monthlyPrice: 6900,
    icon: '🌤️',
    badge: '가장 인기',
    features: ['주간 플래너 발송', '관심 지역 3곳', '주말 여행 날씨', '강수·기온 변화 알림'],
  },
  {
    id: 'pro',
    name: '웨더 프로',
    description: '여러 지역과 상세 지표가 필요한 사용자를 위해',
    monthlyPrice: 12900,
    icon: '⛈️',
    features: ['관심 지역 무제한', '시간별 상세 브리핑', '맞춤 알림 시간', '광고 없는 뉴스레터'],
  },
]

const yearlySaving = computed(() => {
  const selectedPlan = plans.find((plan) => plan.id === selectedPlanId.value)
  return selectedPlan ? selectedPlan.monthlyPrice * 2 : 0
})

// 연간 결제는 10개월 가격으로 12개월을 이용하는 월 환산 금액을 표시합니다.
const displayPrice = (plan: NewsletterPlan) => {
  if (billingCycle.value === 'yearly') {
    return Math.round((plan.monthlyPrice * 10) / 12 / 100) * 100
  }

  return plan.monthlyPrice
}

const selectPlan = (planId: PlanId) => {
  selectedPlanId.value = planId
}

// 실제 결제 대신 선택 결과를 Element Plus 메시지로 확인하는 학습용 동작입니다.
const subscribe = (plan: NewsletterPlan) => {
  selectedPlanId.value = plan.id
  const cycle = billingCycle.value === 'monthly' ? '월간' : '연간'
  ElMessage.success(`${plan.name} ${cycle} 구독 상품을 선택했습니다.`)
}
</script>

<template>
  <main class="products-page">
    <video
      ref="backgroundVideo"
      class="page-background"
      autoplay
      muted
      loop
      playsinline
      preload="metadata"
      aria-hidden="true"
      @loadedmetadata="slowDownVideo"
      @play="slowDownVideo"
    >
      <source :src="mountainVideo" type="video/mp4" />
    </video>
    <div class="background-overlay" aria-hidden="true"></div>
    <div class="products-glow" aria-hidden="true"></div>

    <div class="products-shell">
      <header class="products-header">
        <p class="eyebrow">WEATHER NEWSLETTER</p>
        <h1>날씨를 매일 마주하며<br />일상으로.</h1>
        <p class="description">
          언제든 다른 상품으로 변경하거나
          구독을 멈출 수 있습니다.
        </p>

        <el-radio-group v-model="billingCycle" class="billing-toggle" size="large">
          <el-radio-button value="monthly">월간 결제</el-radio-button>
          <el-radio-button value="yearly">연간 결제 · 2개월 무료</el-radio-button>
        </el-radio-group>
      </header>

      <section class="plan-grid" aria-label="뉴스레터 구독 상품">
        <el-card
          v-for="plan in plans"
          :key="plan.id"
          shadow="never"
          class="plan-card"
          :class="{ selected: selectedPlanId === plan.id }"
          @click="selectPlan(plan.id)"
        >
          <div class="plan-topline">
            <span class="plan-icon" aria-hidden="true">{{ plan.icon }}</span>
            <el-tag v-if="plan.badge" type="primary" effect="dark" round>
              {{ plan.badge }}
            </el-tag>
          </div>

          <h2>{{ plan.name }}</h2>
          <p class="plan-description">{{ plan.description }}</p>

          <div class="price">
            <strong>{{ displayPrice(plan).toLocaleString() }}원</strong>
            <span>/ 월</span>
          </div>
          <p v-if="billingCycle === 'yearly'" class="billing-note">
            연간 결제 기준 월 환산 금액
          </p>

          <el-divider />

          <ul>
            <li v-for="feature in plan.features" :key="feature">
              <span aria-hidden="true">✓</span>{{ feature }}
            </li>
          </ul>

          <el-button
            :type="selectedPlanId === plan.id ? 'primary' : 'default'"
            class="subscribe-button"
            @click.stop="subscribe(plan)"
          >
            {{ selectedPlanId === plan.id ? '이 상품으로 구독하기' : '상품 선택' }}
          </el-button>
        </el-card>
      </section>

      <p v-if="billingCycle === 'yearly'" class="saving-message">
        선택한 상품을 연간 결제하면 총 {{ yearlySaving.toLocaleString() }}원을 절약합니다.
      </p>

      <section class="service-note">
        <span>SKALA PROMISE</span>
        <p>모든 상품은 7일 동안 무료로 체험할 수 있으며, 체험 기간 중에는 결제되지 않습니다.</p>
      </section>
    </div>
  </main>
</template>

<style scoped>
.products-page {
  position: relative;
  min-height: 100svh;
  overflow: hidden;
  isolation: isolate;
  color: #fff;
  background: #08162a;
}

.page-background,
.background-overlay {
  position: fixed;
  inset: 0;
  width: 100%;
  height: 100%;
}

.page-background {
  z-index: -3;
  object-fit: cover;
  object-position: center;
}

.background-overlay {
  z-index: -2;
  background:
    radial-gradient(circle at 50% 6%, rgb(78 153 209 / 18%), transparent 32%),
    radial-gradient(circle at 10% 76%, rgb(55 105 170 / 14%), transparent 30%),
    linear-gradient(165deg, rgb(10 29 50 / 36%), rgb(4 15 31 / 74%) 58%, rgb(2 8 18 / 88%));
  pointer-events: none;
}

.products-glow {
  position: fixed;
  top: 25%;
  left: 50%;
  width: 520px;
  height: 260px;
  border-radius: 50%;
  background: rgb(103 188 244 / 10%);
  filter: blur(90px);
  pointer-events: none;
  transform: translateX(-50%);
}

.products-shell {
  position: relative;
  width: min(calc(100% - 40px), 1100px);
  margin: 0 auto;
  padding: 124px 0 58px;
  --el-color-primary: #6ebced;
  --el-border-color-light: rgb(255 255 255 / 12%);
}

.products-header {
  display: grid;
  justify-items: center;
  text-align: center;
}

.eyebrow {
  margin: 0 0 10px;
  color: #8fd1ff;
  font-size: 11px;
  font-weight: 500;
  letter-spacing: 0.15em;
}

h1 {
  margin: 0;
  font-size: clamp(38px, 6vw, 62px);
  font-weight: 400;
  letter-spacing: -0.05em;
  line-height: 1.12;
}

.description {
  max-width: 570px;
  margin: 20px 0 26px;
  color: rgb(255 255 255 / 58%);
  line-height: 1.7;
}

.billing-toggle {
  padding: 3px;
  border: 1px solid rgb(255 255 255 / 13%);
  border-radius: 12px;
  background: rgb(255 255 255 / 6%);
}

.billing-toggle :deep(.el-radio-button__inner) {
  border: 0;
  background: transparent;
  color: rgb(255 255 255 / 54%);
  box-shadow: none;
}

.billing-toggle :deep(.el-radio-button__original-radio:checked + .el-radio-button__inner) {
  border-radius: 9px;
  background: rgb(255 255 255 / 16%);
  color: #fff;
  box-shadow: none;
}

.plan-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
  margin-top: 42px;
}

.plan-card {
  border-color: rgb(255 255 255 / 13%);
  border-radius: 22px;
  background: rgb(15 33 57 / 10%);
  color: #fff;
  cursor: pointer;
  backdrop-filter: blur(22px) saturate(125%);
  -webkit-backdrop-filter: blur(22px) saturate(125%);
  transition:
    border-color 0.2s,
    background-color 0.2s,
    transform 0.2s;
}

.plan-card:hover,
.plan-card.selected {
  border-color: rgb(121 202 250 / 52%);
  background: rgb(25 52 82 / 20%);
  transform: translateY(-5px);
}

.plan-card :deep(.el-card__body) {
  display: flex;
  min-height: 510px;
  flex-direction: column;
  padding: 24px;
}

.plan-topline {
  display: flex;
  min-height: 39px;
  align-items: center;
  justify-content: space-between;
}

.plan-icon {
  font-size: 30px;
}

.plan-card h2 {
  margin: 24px 0 6px;
  font-size: 22px;
  font-weight: 500;
}

.plan-description {
  min-height: 43px;
  margin: 0;
  color: rgb(255 255 255 / 52%);
  font-size: 13px;
  line-height: 1.6;
}

.price {
  display: flex;
  align-items: baseline;
  gap: 5px;
  margin-top: 25px;
}

.price strong {
  font-size: 30px;
  font-weight: 400;
}

.price span,
.billing-note {
  color: rgb(255 255 255 / 48%);
  font-size: 12px;
}

.billing-note {
  margin: 3px 0 0;
}

.plan-card :deep(.el-divider) {
  margin: 23px 0;
  border-color: rgb(255 255 255 / 11%);
}

.plan-card ul {
  display: grid;
  gap: 13px;
  margin: 0 0 28px;
  padding: 0;
  list-style: none;
}

.plan-card li {
  display: flex;
  gap: 9px;
  color: rgb(255 255 255 / 68%);
  font-size: 13px;
}

.plan-card li span {
  color: #83cff8;
}

.subscribe-button {
  width: 100%;
  margin-top: auto;
}

.saving-message {
  margin: 20px 0 0;
  color: #8fd1ff;
  font-size: 13px;
  text-align: center;
}

.service-note {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 14px;
  margin-top: 34px;
  color: rgb(255 255 255 / 48%);
  font-size: 12px;
  text-align: center;
}

.service-note span {
  color: #8fd1ff;
  font-size: 10px;
  letter-spacing: 0.12em;
}

.service-note p {
  margin: 0;
}

@media (max-width: 850px) {
  .plan-grid {
    grid-template-columns: 1fr;
    max-width: 540px;
    margin-right: auto;
    margin-left: auto;
  }

  .plan-card :deep(.el-card__body) {
    min-height: auto;
  }
}

@media (max-width: 520px) {
  .products-shell {
    width: min(calc(100% - 28px), 1100px);
    padding-top: 104px;
  }

  .service-note {
    align-items: flex-start;
    flex-direction: column;
    text-align: left;
  }
}
</style>
