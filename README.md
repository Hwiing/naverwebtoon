# SKALA Weather

Vue 3, TypeScript, Pinia, Vue Router, Element Plus와 Open-Meteo로 만든 날씨 대시보드입니다.

## Recommended IDE Setup

[VS Code](https://code.visualstudio.com/) + [Vue (Official)](https://marketplace.visualstudio.com/items?itemName=Vue.volar) (and disable Vetur).

## Recommended Browser Setup

- Chromium-based browsers (Chrome, Edge, Brave, etc.):
  - [Vue.js devtools](https://chromewebstore.google.com/detail/vuejs-devtools/nhdogjmejiglipccpnnnanhbledajbpd)
  - [Turn on Custom Object Formatter in Chrome DevTools](http://bit.ly/object-formatters)
- Firefox:
  - [Vue.js devtools](https://addons.mozilla.org/en-US/firefox/addon/vue-js-devtools/)
  - [Turn on Custom Object Formatter in Firefox DevTools](https://fxdx.dev/firefox-devtools-custom-object-formatters/)

## Type Support for `.vue` Imports in TS

TypeScript cannot handle type information for `.vue` imports by default, so we replace the `tsc` CLI with `vue-tsc` for type checking. In editors, we need [Volar](https://marketplace.visualstudio.com/items?itemName=Vue.volar) to make the TypeScript language service aware of `.vue` types.

## Customize configuration

See [Vite Configuration Reference](https://vite.dev/config/).

## Project Setup

```sh
npm install
cp .env.example .env.local
```

Open-Meteo 무료 API는 키가 필요하지 않습니다. 별도 API 키가 제공되는 요금제를 사용할
때만 `.env.local`의 `VITE_OPEN_METEO_API_KEY`에 입력하세요. `.env.local`은 Git에서
제외됩니다. 단, `VITE_` 환경 변수는 브라우저 번들에서 확인할 수 있으므로 실제 비밀키를
완전히 숨겨야 한다면 서버 또는 서버리스 프록시가 필요합니다.

### Compile and Hot-Reload for Development

```sh
npm run dev
```

### Type-Check, Compile and Minify for Production

```sh
npm run build
```

`npm run build`는 ESLint, TypeScript 검사와 정적 사이트 빌드를 함께 실행합니다. 생성된
`dist` 폴더는 Node.js 서버 없이 정적 호스팅할 수 있으며, `main` 브랜치에 푸시하면
GitHub Actions가 GitHub Pages에 자동 배포합니다.

### ESLint

```sh
npm run lint
npm run lint:fix
```
