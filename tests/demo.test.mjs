import test from "node:test";
import assert from "node:assert/strict";
import { characterErrorRate, normalizeTranscript } from "../src/lib/cer.ts";
import { interpretSearch, searchExperiences } from "../src/lib/search.ts";
import {
  cleanName,
  phonetic,
  romanize,
  nameSimilarity,
  rankVessels,
} from "../src/lib/vessel.ts";
import {
  evidenceCases,
  evidencePayload,
  evidenceFields,
  findEvidence,
} from "../src/lib/evidence.ts";

test("CER counts substitution, deletion, insertion and uses reference length", () => {
  const substitute = characterErrorRate("가나다", "가라다");
  assert.equal(substitute.substitutions, 1);
  assert.equal(substitute.errors, 1);
  assert.equal(substitute.characters, 3);
  assert.equal(characterErrorRate("가나다", "가다").deletions, 1);
  assert.equal(characterErrorRate("가다", "가나다").insertions, 1);
});

test("CER preserves >100% over-generation and empty-reference undefined rate", () => {
  assert.equal(characterErrorRate("가", "가나다라").rate, 300);
  assert.equal(characterErrorRate("", "가").rate, null);
  assert.equal(characterErrorRate("", "").rate, null);
});

test("CER applies NFC and optional space removal, without spelling correction", () => {
  assert.equal(characterErrorRate("가\n 나", "가 나").rate, 0);
  assert.equal(characterErrorRate("가 나", "가나", true).rate, 0);
  assert.equal(characterErrorRate("가 나", "가나").deletions, 1);
  assert.notEqual(characterErrorRate("할께", "할게").rate, 0);
});

test("CER trace reconstructs both texts for all edit types", () => {
  for (const [reference, prediction] of [
    ["가나다라", "나다마"],
    ["aabbcc", "aabcabc"],
    ["🌿가", "🌳가나"],
    ["", "abc"],
  ]) {
    const result = characterErrorRate(reference, prediction);
    assert.equal(
      result.edits.map((edit) => edit.reference).join(""),
      normalizeTranscript(reference),
    );
    assert.equal(
      result.edits.map((edit) => edit.prediction).join(""),
      normalizeTranscript(prediction),
    );
    assert.equal(
      result.errors,
      result.substitutions + result.deletions + result.insertions,
    );
  }
  assert.throws(() => characterErrorRate("가".repeat(801), ""), RangeError);
});

test("search applies AND across fields and OR within activities", () => {
  const parsed = interpretSearch(
    "서울에서 주말에 무료로 할 수 있는 요가나 클라이밍",
  );
  assert.equal(parsed.error, "");
  assert.equal(parsed.constraints.region, "서울");
  const result = searchExperiences(parsed.constraints);
  assert.deepEqual(
    result.map((item) => item.id),
    ["ex-1", "ex-10"],
  );
  assert.ok(
    result.every(
      (item) => item.cost === 0 && item.weekend && item.region.includes("서울"),
    ),
  );
});

test("search follows up on the real previous conditions and removes excluded activities", () => {
  const first = interpretSearch("서울 요가나 클라이밍 무료").constraints;
  const next = interpretSearch("클라이밍 빼고 주말만", first);
  assert.equal(next.constraints.region, "서울");
  assert.deepEqual(next.constraints.activities, ["요가"]);
  assert.deepEqual(
    searchExperiences(next.constraints).map((item) => item.id),
    ["ex-10"],
  );
  assert.equal(first.excludedActivities, undefined);
});

test("search interprets no-card online requests and can produce zero results", () => {
  const parsed = interpretSearch("카드 등록 없이 온라인 코딩 체험");
  assert.deepEqual(
    searchExperiences(parsed.constraints).map((item) => item.id),
    ["ex-9"],
  );
  assert.equal(
    searchExperiences(interpretSearch("부산 무료 요가").constraints).length,
    0,
  );
});

test("search can restore an excluded activity and relax a card condition", () => {
  const prior = {
    activities: ["요가"],
    excludedActivities: ["클라이밍"],
    conditions: ["no_card"],
  };
  const restored = interpretSearch("클라이밍으로 바꿔", prior).constraints;
  assert.deepEqual(restored.activities, ["클라이밍"]);
  assert.deepEqual(restored.excludedActivities, []);
  assert.ok(searchExperiences(restored).length > 0);
  assert.equal(
    interpretSearch("카드 등록해도 괜찮아", prior).constraints.conditions,
    undefined,
  );
  assert.deepEqual(prior.excludedActivities, ["클라이밍"]);
});

test("search retains a specific district when both province and district are provided", () => {
  assert.equal(
    interpretSearch("경기 수원 무료 체험").constraints.region,
    "수원",
  );
  assert.equal(
    interpretSearch("서울 성수 클라이밍").constraints.region,
    "성수",
  );
});

test("search rejects unsupported requirements and undefined nearby location", () => {
  const previous = { region: "서울" };
  assert.match(
    interpretSearch("주차 가능한 무료 요가", previous).error,
    /주차/,
  );
  assert.deepEqual(
    interpretSearch("주차 가능한 무료 요가", previous).constraints,
    previous,
  );
  assert.match(interpretSearch("내 주변 체험").error, /기준 지역/);
  assert.ok(interpretSearch("아무말").error);
});

test("vessel normalization follows the repository's decomposition and replacement order", () => {
  assert.equal(cleanName("ＢＬＵＥ - ocean"), "BLUEOCEAN");
  assert.equal(romanize("한글 12"), "hangeul12");
  assert.equal(phonetic("PHOENIX"), "poeniks");
  assert.equal(phonetic("SUNRISE"), "sunrise");
  assert.equal(nameSimilarity("abc", "abc"), 1);
  assert.equal(nameSimilarity("abcd", "abxd"), 0.75);
  assert.equal(nameSimilarity("", "abc"), 0);
});

test("phonetic matching changes the top candidate when tonnage is misleading", () => {
  assert.equal(rankVessels("블루 오션", 18000, false)[0].name, "BLUE PEARL");
  assert.equal(rankVessels("블루 오션", 18000, true)[0].name, "BLUE OCEAN");
  assert.equal(rankVessels("BLUE OCEAN", 18240, true)[0].score, 1.015);
});

test("vessel input with missing tonnage stays finite and deterministic", () => {
  const result = rankVessels("블루 오션", null, true);
  assert.ok(
    result.every(
      (item) => Number.isFinite(item.score) && item.tonnageScore === 0,
    ),
  );
  assert.deepEqual(
    rankVessels("", null, true).map((item) => item.id),
    rankVessels("", null, true).map((item) => item.id),
  );
  assert.equal(rankVessels("블루 오션", 18400, true, 0)[0].name, "BLUE ORION");
});

test("evidence retrieval returns no invented case for an unrelated claim", () => {
  assert.equal(findEvidence("100% 친환경 포장")[0].item.id, "DEMO-E02");
  assert.equal(findEvidence("누구나 반값 할인")[0].item.id, "DEMO-E01");
  assert.equal(findEvidence("오늘은 날씨가 맑다").length, 0);
});

test("evidence payload includes only selected fields and always retains case ID", () => {
  const result = JSON.parse(
    evidencePayload(evidenceCases[0], ["claim", "reason"]),
  );
  assert.deepEqual(Object.keys(result), ["caseId", "claim", "reason"]);
  assert.equal(result.reason, evidenceCases[0].fields.reason);
  assert.deepEqual(JSON.parse(evidencePayload(evidenceCases[0], [])), {
    caseId: "DEMO-E01",
  });
  assert.equal(
    Object.keys(
      JSON.parse(
        evidencePayload(
          evidenceCases[0],
          evidenceFields.map((field) => field.key),
        ),
      ),
    ).length,
    7,
  );
});
