<script setup lang="ts">
import { reactive, ref } from 'vue'
import {
  ElButton,
  ElCheckbox,
  ElForm,
  ElFormItem,
  ElInput,
  ElMessage,
  ElOption,
  ElSelect,
  type FormInstance,
  type FormRules,
} from 'element-plus'
import mountainVideo from '../assets/mountain.mp4'

// 회원가입 폼이 보관하는 모든 필드의 TypeScript 자료형입니다.
interface SignupForm {
  name: string
  email: string
  password: string
  confirmPassword: string
  interests: string[]
  agree: boolean
}

const formRef = ref<FormInstance>()
const isSubmitting = ref(false)

// reactive를 사용해 여러 입력 필드를 하나의 반응형 객체로 관리합니다.
const form = reactive<SignupForm>({
  name: '',
  email: '',
  password: '',
  confirmPassword: '',
  interests: [],
  agree: false,
})

// Element Plus가 입력 시점마다 확인할 유효성 검사 규칙입니다.
const rules = reactive<FormRules<SignupForm>>({
  name: [
    { required: true, message: '이름을 입력해 주세요.', trigger: 'blur' },
    { min: 2, message: '이름은 두 글자 이상 입력해 주세요.', trigger: 'blur' },
  ],
  email: [
    { required: true, message: '이메일을 입력해 주세요.', trigger: 'blur' },
    { type: 'email', message: '올바른 이메일 형식이 아닙니다.', trigger: 'blur' },
  ],
  password: [
    { required: true, message: '비밀번호를 입력해 주세요.', trigger: 'blur' },
    { min: 8, message: '비밀번호는 8자 이상이어야 합니다.', trigger: 'blur' },
  ],
  confirmPassword: [
    { required: true, message: '비밀번호를 다시 입력해 주세요.', trigger: 'blur' },
    {
      validator: (_rule: unknown, value: string, callback: (error?: Error) => void) => {
        if (value !== form.password) callback(new Error('비밀번호가 일치하지 않습니다.'))
        else callback()
      },
      trigger: 'blur',
    },
  ],
  agree: [
    {
      validator: (_rule: unknown, value: boolean, callback: (error?: Error) => void) => {
        if (!value) callback(new Error('이용약관에 동의해 주세요.'))
        else callback()
      },
      trigger: 'change',
    },
  ],
})

// 모든 규칙을 통과했을 때만 가입 완료 메시지를 보여주고 폼을 초기화합니다.
// 현재는 서버가 없으므로 0.5초 대기만 넣은 목업 제출 동작입니다.
const submitForm = async () => {
  if (!formRef.value) return

  const isValid = await formRef.value.validate().catch(() => false)
  if (!isValid) return

  isSubmitting.value = true
  await new Promise((resolve) => window.setTimeout(resolve, 500))
  isSubmitting.value = false
  ElMessage.success(`${form.name}님, 회원가입이 완료되었습니다.`)
  formRef.value.resetFields()
}
</script>

<template>
  <main class="signup-page">
    <video
      class="page-background"
      autoplay
      muted
      loop
      playsinline
      preload="metadata"
      aria-hidden="true"
    >
      <source :src="mountainVideo" type="video/mp4" />
    </video>
    <div class="background-overlay" aria-hidden="true"></div>
    <div class="page-glow" aria-hidden="true"></div>

    <div class="signup-layout">
      <section class="signup-intro">
        <p class="eyebrow">JOIN SKALA WEATHER</p>
        <h1>나만의 날씨 생활을<br />시작해 보세요.</h1>
        <p>
          관심 지역과 날씨 소식을 한곳에서 관리하고, 원하는 뉴스레터를 편리하게
          받아볼 수 있습니다.
        </p>

        <ul>
          <li><span>01</span> 관심 지역 날씨 모아보기</li>
          <li><span>02</span> 맞춤형 뉴스레터 설정</li>
          <li><span>03</span> 중요 기상 변화 알림</li>
        </ul>
      </section>

      <section class="signup-card">
        <div class="card-heading">
          <p>CREATE ACCOUNT</p>
          <h2>회원가입</h2>
        </div>

        <el-form ref="formRef" :model="form" :rules="rules" label-position="top" size="large">
          <el-form-item label="이름" prop="name">
            <el-input v-model="form.name" placeholder="이름을 입력하세요" autocomplete="name" />
          </el-form-item>

          <el-form-item label="이메일" prop="email">
            <el-input
              v-model="form.email"
              type="email"
              placeholder="weather@example.com"
              autocomplete="email"
            />
          </el-form-item>

          <div class="password-grid">
            <el-form-item label="비밀번호" prop="password">
              <el-input
                v-model="form.password"
                type="password"
                placeholder="8자 이상"
                show-password
                autocomplete="new-password"
              />
            </el-form-item>

            <el-form-item label="비밀번호 확인" prop="confirmPassword">
              <el-input
                v-model="form.confirmPassword"
                type="password"
                placeholder="한 번 더 입력"
                show-password
                autocomplete="new-password"
              />
            </el-form-item>
          </div>

          <el-form-item label="관심 날씨" prop="interests">
            <el-select
              v-model="form.interests"
              multiple
              collapse-tags
              placeholder="관심 있는 날씨를 선택하세요"
            >
              <el-option label="맑은 날" value="sunny" />
              <el-option label="비 소식" value="rain" />
              <el-option label="기온 변화" value="temperature" />
              <el-option label="여행 날씨" value="travel" />
            </el-select>
          </el-form-item>

          <el-form-item prop="agree" class="agreement-item">
            <el-checkbox v-model="form.agree">
              이용약관 및 개인정보 처리방침에 동의합니다.
            </el-checkbox>
          </el-form-item>

          <el-button
            type="primary"
            class="submit-button"
            :loading="isSubmitting"
            @click="submitForm"
          >
            계정 만들기
          </el-button>
        </el-form>
      </section>
    </div>
  </main>
</template>

<style scoped>
.signup-page {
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
    radial-gradient(circle at 18% 28%, rgb(72 144 199 / 18%), transparent 31%),
    radial-gradient(circle at 84% 76%, rgb(61 101 169 / 16%), transparent 32%),
    linear-gradient(150deg, rgb(9 27 49 / 35%), rgb(4 14 29 / 76%) 62%, rgb(2 8 18 / 88%));
  pointer-events: none;
}

.page-glow {
  position: fixed;
  top: 20%;
  right: 5%;
  width: 320px;
  height: 320px;
  border-radius: 50%;
  background: rgb(112 194 255 / 10%);
  filter: blur(80px);
  pointer-events: none;
}

.signup-layout {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 0.85fr) minmax(380px, 1.15fr);
  gap: 58px;
  width: min(calc(100% - 40px), 1020px);
  margin: 0 auto;
  padding: 128px 0 60px;
}

.signup-intro {
  align-self: center;
}

.eyebrow,
.card-heading p {
  margin: 0 0 10px;
  color: #8fd1ff;
  font-size: 11px;
  font-weight: 500;
  letter-spacing: 0.14em;
}

.signup-intro h1 {
  margin: 0;
  font-size: clamp(38px, 5vw, 58px);
  font-weight: 400;
  letter-spacing: -0.05em;
  line-height: 1.12;
}

.signup-intro > p:not(.eyebrow) {
  margin: 22px 0 0;
  color: rgb(255 255 255 / 58%);
  line-height: 1.75;
}

.signup-intro ul {
  display: grid;
  gap: 12px;
  margin: 34px 0 0;
  padding: 0;
  list-style: none;
}

.signup-intro li {
  display: flex;
  align-items: center;
  gap: 12px;
  color: rgb(255 255 255 / 70%);
  font-size: 13px;
}

.signup-intro li span {
  color: #8fd1ff;
  font-size: 10px;
}

.signup-card {
  padding: 30px;
  border: 1px solid rgb(255 255 255 / 15%);
  border-radius: 24px;
  background: rgb(16 34 58 / 18%);
  box-shadow: 0 24px 60px rgb(0 7 20 / 24%);
  backdrop-filter: blur(24px) saturate(125%);
  -webkit-backdrop-filter: blur(24px) saturate(125%);
  --el-color-primary: #71bded;
  --el-color-danger: #ff8c9a;
  --el-text-color-regular: rgb(255 255 255 / 82%);
  --el-text-color-placeholder: rgb(255 255 255 / 34%);
}

.card-heading {
  margin-bottom: 24px;
}

.card-heading h2 {
  margin: 0;
  font-size: 28px;
  font-weight: 400;
}

.password-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.signup-card :deep(.el-form-item__label) {
  color: rgb(255 255 255 / 65%);
}

.signup-card :deep(.el-input__wrapper),
.signup-card :deep(.el-select__wrapper) {
  background: rgb(255 255 255 / 7%);
  box-shadow: 0 0 0 1px rgb(255 255 255 / 13%) inset;
}

.signup-card :deep(.el-input__inner),
.signup-card :deep(.el-select__selected-item) {
  color: #fff;
}

.signup-card :deep(.el-checkbox__label) {
  color: rgb(255 255 255 / 58%);
  white-space: normal;
}

.agreement-item {
  margin-bottom: 18px;
}

.submit-button {
  width: 100%;
  border: 0;
  background: linear-gradient(120deg, #77c5f3, #4d92d4);
  color: #071629;
  font-weight: 500;
}

@media (max-width: 800px) {
  .signup-layout {
    grid-template-columns: 1fr;
    gap: 36px;
    max-width: 600px;
  }
}

@media (max-width: 520px) {
  .signup-layout {
    width: min(calc(100% - 28px), 600px);
    padding-top: 104px;
  }

  .signup-card {
    padding: 22px 18px;
  }

  .password-grid {
    grid-template-columns: 1fr;
    gap: 0;
  }
}
</style>
