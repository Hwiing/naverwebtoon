import { globalIgnores } from 'eslint/config'
import pluginVue from 'eslint-plugin-vue'
import globals from 'globals'
import { withVueTs, vueTsConfigs } from '@vue/eslint-config-typescript'

// Vue와 TypeScript 권장 규칙을 함께 사용하고 빌드 결과물은 검사에서 제외합니다.
export default withVueTs(
  globalIgnores(['dist/**', 'node_modules/**', 'coverage/**']),
  pluginVue.configs['flat/essential'],
  vueTsConfigs.recommended,
  {
    files: ['**/*.{ts,vue}'],
    languageOptions: {
      // Vue 앱은 브라우저에서 실행되므로 window 같은 전역 객체를 허용합니다.
      globals: globals.browser,
    },
  },
)
