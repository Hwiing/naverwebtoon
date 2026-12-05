<script setup lang="ts">
import type { Project } from "../data/projects";

defineProps<{ project: Project; compact?: boolean }>();
</script>

<template>
  <div
    class="project-cover"
    :class="[project.id, { compact }]"
    aria-hidden="true"
  >
    <div class="cover-topline">
      <span>PROJECT</span><span>{{ project.category }}</span>
    </div>
    <div class="cover-heading">
      <span class="cover-kicker">{{ project.coverEnglish }}</span>
      <strong
        ><span v-for="line in project.coverTitle" :key="line">{{
          line
        }}</span></strong
      >
    </div>

    <div v-if="project.id === 'dongne'" class="cover-art language-art">
      <div class="language-orbit orbit-one"></div>
      <div class="language-orbit orbit-two"></div>
      <span class="floating-glyph glyph-one">가</span>
      <span class="floating-glyph glyph-two">?</span>
      <div class="chat-question">
        내 주변 무료 체험 찾아줘<span class="chat-tail"></span>
      </div>
      <div class="parser-window">
        <div class="window-bar">
          <span></span><span></span><span></span><small>intent.parser</small>
        </div>
        <div class="code-line"><i>{</i></div>
        <div class="code-line"><em>"지역"</em> : <b>"내 주변"</b>,</div>
        <div class="code-line"><em>"조건"</em> : <b>"무료 체험"</b></div>
        <div class="code-line"><i>}</i><span class="cursor"></span></div>
      </div>
      <div class="model-chip">60M <span>·</span> 100M</div>
    </div>

    <div v-else-if="project.id === 'nonhee'" class="cover-art handwriting-art">
      <div class="paper-shadow"></div>
      <div class="essay-paper">
        <span class="paper-label">나의 생각을 적어 보아요.</span>
        <div class="handwritten">
          나는 오늘<br />새로운 꿈을<br /><span>발견했다.</span>
        </div>
        <span class="paper-spark">✳</span>
        <div class="scan-frame"></div>
      </div>
      <div class="recognition-tag">
        <span class="tiny-check">✓</span> 생각을 읽는 기술
      </div>
      <svg class="pencil" viewBox="0 0 30 180" fill="none">
        <path
          d="M4 20h22v124L15 175 4 144z"
          fill="#ff805a"
          stroke="#793d25"
          stroke-width="1.5"
        />
        <path d="M4 144h22l-11 31z" fill="#f7dfb4" />
        <path d="m11 165 4 10 4-10z" fill="#493b37" />
        <path d="M11 23v120M20 23v120" stroke="#ffd09d" stroke-width="2" />
        <path d="M4 20v-7a11 11 0 0 1 22 0v7z" fill="#f4c1ac" />
        <path d="M4 20h22" stroke="#793d25" stroke-width="3" />
      </svg>
    </div>

    <div v-else-if="project.id === 'evidence'" class="cover-art evidence-art">
      <div class="source-paper paper-back">
        <span>DECISION</span><i></i><i></i><i></i><i></i>
      </div>
      <div class="source-paper paper-front">
        <span>판단의 근거</span><i></i><i class="highlight"></i><i></i
        ><i class="highlight short"></i><i></i>
      </div>
      <svg class="evidence-lines" viewBox="0 0 280 160" fill="none">
        <path
          d="M90 40h65v45h48M100 100h55V85M155 85v60h48"
          stroke="#259879"
          stroke-width="1.5"
          stroke-dasharray="4 4"
        />
        <circle cx="155" cy="85" r="5" fill="#007b5d" />
      </svg>
      <div class="data-chip chip-claim"><span>주장</span><b>Claim</b></div>
      <div class="data-chip chip-context"><span>맥락</span><b>Context</b></div>
      <div class="data-chip chip-evidence">
        <span>판단 근거</span><b>Evidence</b>
      </div>
    </div>

    <div v-else class="cover-art vessel-art">
      <div class="radar-circle radar-one"></div>
      <div class="radar-circle radar-two"></div>
      <div class="radar-circle radar-three"></div>
      <svg class="ship-illustration" viewBox="0 0 300 210" fill="none">
        <path
          d="m34 136 74 22 143-54-65-22z"
          fill="#d1e3df"
          stroke="#d1e3df"
          stroke-width="2"
        />
        <path d="m34 136 19 35 64 21 128-54 6-34-143 54z" fill="#5b8b95" />
        <path d="m108 158 9 34 128-54 6-34z" fill="#315c70" />
        <path d="m71 125 27 9 108-40-25-9z" fill="#e0f0ec" />
        <path d="m84 107 27 9 1 25-27-9z" fill="#bdd8d4" />
        <path d="m111 116 56-21v25l-55 21z" fill="#69a49f" />
        <path d="m84 107 56-21 27 9-56 21z" fill="#edfaf2" />
        <path d="m147 82 25 8v25l-25-8z" fill="#dcebe2" />
        <path d="m172 90 27-10v25l-27 10z" fill="#78aba7" />
        <path d="m147 82 27-10 25 8-27 10z" fill="#eff9f1" />
        <path d="M174 73V45m-10 13h20" stroke="#d3e9e1" stroke-width="3" />
        <path
          d="m94 117 10 3m45-25 14 4m14-3 14-5"
          stroke="#234e60"
          stroke-width="3"
        />
        <path
          d="m39 184 57 19m35-1 119-51M33 172l-13-4m238-27 18-8"
          stroke="#5a999b"
          stroke-width="1.5"
        />
      </svg>
      <span class="radar-dot dot-one"></span
      ><span class="radar-dot dot-two"></span>
      <div class="vessel-match">
        <span class="tiny-check">✓</span> MATCH FOUND
      </div>
      <div class="vessel-coordinates">NAME · TONNAGE · DIMENSIONS</div>
    </div>

    <div class="cover-bottom">
      <span>{{ project.service }}</span
      ><span class="cover-mark">H.</span>
    </div>
  </div>
</template>
