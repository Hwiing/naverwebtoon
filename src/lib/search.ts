export interface Experience {
  id: string;
  title: string;
  region: string;
  activity: string;
  cost: number;
  card: boolean;
  indoor: boolean;
  weekend: boolean;
  child: boolean;
  mode: "online" | "offline";
}
export const experiences: Experience[] = [
  {
    id: "ex-1",
    title: "성수 클라이밍 첫 수업",
    region: "서울 성수",
    activity: "클라이밍",
    cost: 0,
    card: false,
    indoor: true,
    weekend: true,
    child: false,
    mode: "offline",
  },
  {
    id: "ex-2",
    title: "마포 요가 오픈 클래스",
    region: "서울 마포",
    activity: "요가",
    cost: 0,
    card: false,
    indoor: true,
    weekend: false,
    child: false,
    mode: "offline",
  },
  {
    id: "ex-3",
    title: "서울숲 가족 자연 체험",
    region: "서울 성수",
    activity: "숲",
    cost: 0,
    card: false,
    indoor: false,
    weekend: true,
    child: true,
    mode: "offline",
  },
  {
    id: "ex-4",
    title: "판교 어린이 코딩 교실",
    region: "경기 성남 판교",
    activity: "코딩",
    cost: 0,
    card: false,
    indoor: true,
    weekend: true,
    child: true,
    mode: "offline",
  },
  {
    id: "ex-5",
    title: "부산 바다 박물관 탐방",
    region: "부산",
    activity: "박물관",
    cost: 0,
    card: false,
    indoor: true,
    weekend: true,
    child: true,
    mode: "offline",
  },
  {
    id: "ex-6",
    title: "서울 도자기 공방 체험",
    region: "서울 강남",
    activity: "공방",
    cost: 15000,
    card: false,
    indoor: true,
    weekend: true,
    child: false,
    mode: "offline",
  },
  {
    id: "ex-7",
    title: "부산 실내 클라이밍",
    region: "부산",
    activity: "클라이밍",
    cost: 0,
    card: false,
    indoor: true,
    weekend: true,
    child: false,
    mode: "offline",
  },
  {
    id: "ex-8",
    title: "AI 디자인 도구 14일 체험",
    region: "전국",
    activity: "디자인",
    cost: 0,
    card: true,
    indoor: true,
    weekend: true,
    child: false,
    mode: "online",
  },
  {
    id: "ex-9",
    title: "온라인 코딩 입문 수업",
    region: "전국",
    activity: "코딩",
    cost: 0,
    card: false,
    indoor: true,
    weekend: true,
    child: true,
    mode: "online",
  },
  {
    id: "ex-10",
    title: "강남 요가 주말 체험",
    region: "서울 강남",
    activity: "요가",
    cost: 0,
    card: false,
    indoor: true,
    weekend: true,
    child: false,
    mode: "offline",
  },
  {
    id: "ex-11",
    title: "성수 전기차 시승",
    region: "서울 성수",
    activity: "시승",
    cost: 0,
    card: false,
    indoor: false,
    weekend: true,
    child: false,
    mode: "offline",
  },
  {
    id: "ex-12",
    title: "수원 공방 첫 클래스",
    region: "경기 수원",
    activity: "공방",
    cost: 0,
    card: false,
    indoor: true,
    weekend: true,
    child: true,
    mode: "offline",
  },
];
export interface SearchConditions {
  region?: string;
  activities?: string[];
  excludedActivities?: string[];
  cost?: "zero_cost";
  conditions?: string[];
  indoor?: boolean;
  date?: "weekend";
  audience?: "child";
  locationMode?: "online" | "offline";
}
const activityWords = [
  "클라이밍",
  "요가",
  "코딩",
  "박물관",
  "공방",
  "숲",
  "시승",
  "디자인",
];
const regionWords = [
  "서울",
  "부산",
  "성수",
  "마포",
  "강남",
  "판교",
  "성남",
  "수원",
  "경기",
];

export function interpretSearch(
  message: string,
  previous: SearchConditions = {},
) {
  const text = message.normalize("NFC").trim().slice(0, 300);
  const constraints: SearchConditions = { ...previous };
  const unsupported = text.match(
    /주차|휠체어|반려동물|예약\s*가능|남은\s*자리|내일|오늘|다음\s*주|오전|오후|저녁|\d+\s*(?:시|명|살|세|km|킬로|원|만원)/g,
  );
  if (unsupported)
    return {
      constraints: previous,
      error: `${[...new Set(unsupported)].join(" · ")} 조건은 이 데모에서 지원하지 않습니다.`,
    };
  if (
    /근처|주변|가까운/.test(text) &&
    !regionWords.some((region) => text.includes(region)) &&
    !previous.region
  )
    return {
      constraints: previous,
      error: "서울, 부산, 성수 등 기준 지역을 입력해 주세요.",
    };
  let recognized = false;
  const regions = regionWords.filter((word) => text.includes(word));
  const region =
    regions.find((word) => !["서울", "부산", "경기"].includes(word)) ??
    regions[0];
  if (region) {
    constraints.region = region;
    recognized = true;
  }
  if (/전국|지역.*상관\s*없/.test(text)) {
    delete constraints.region;
    recognized = true;
  }
  const mentioned = activityWords.filter((word) => text.includes(word));
  const excluded = mentioned.filter((word) =>
    new RegExp(`${word}(?:은|는|도|를|을)?\\s*(?:말고|제외|빼|싫|아닌)`).test(
      text,
    ),
  );
  const included = mentioned.filter((word) => !excluded.includes(word));
  if (included.length) {
    constraints.activities = included;
    constraints.excludedActivities = constraints.excludedActivities?.filter(
      (word) => !included.includes(word),
    );
    recognized = true;
  }
  if (excluded.length) {
    constraints.excludedActivities = [
      ...new Set([...(constraints.excludedActivities ?? []), ...excluded]),
    ];
    constraints.activities = constraints.activities?.filter(
      (word) => !excluded.includes(word),
    );
    recognized = true;
  }
  if (/활동.*상관\s*없|종류.*상관\s*없/.test(text)) {
    delete constraints.activities;
    delete constraints.excludedActivities;
    recognized = true;
  }
  if (/무료|돈\s*안|비용\s*없/.test(text)) {
    constraints.cost = "zero_cost";
    recognized = true;
  }
  if (/유료.*(?:괜찮|포함)|비용.*상관\s*없/.test(text)) {
    delete constraints.cost;
    recognized = true;
  }
  if (/카드.*(?:없이|없는|필요\s*없|등록\s*안)/.test(text)) {
    constraints.conditions = ["no_card"];
    recognized = true;
  }
  if (/카드.*(?:상관\s*없|등록.*(?:괜찮|가능)|있어도)/.test(text)) {
    delete constraints.conditions;
    recognized = true;
  }
  if (/실내/.test(text)) {
    constraints.indoor = true;
    recognized = true;
  }
  if (/야외|실외/.test(text)) {
    constraints.indoor = false;
    recognized = true;
  }
  if (/장소.*상관\s*없|실내.*상관\s*없/.test(text)) {
    delete constraints.indoor;
    recognized = true;
  }
  if (/주말/.test(text)) {
    constraints.date = "weekend";
    recognized = true;
  }
  if (/요일.*상관\s*없|날짜.*상관\s*없/.test(text)) {
    delete constraints.date;
    recognized = true;
  }
  if (/아이|어린이|아동/.test(text)) {
    constraints.audience = "child";
    recognized = true;
  }
  if (/온라인/.test(text)) {
    constraints.locationMode = "online";
    recognized = true;
  }
  if (/오프라인/.test(text)) {
    constraints.locationMode = "offline";
    recognized = true;
  }
  if (!recognized)
    return {
      constraints: previous,
      error: "지역·활동·무료·주말·실내 등 검색할 조건을 입력해 주세요.",
    };
  return { constraints, error: "" };
}

export function searchExperiences(conditions: SearchConditions) {
  return experiences.filter(
    (item) =>
      (!conditions.region || item.region.includes(conditions.region)) &&
      (!conditions.activities?.length ||
        conditions.activities.includes(item.activity)) &&
      !conditions.excludedActivities?.includes(item.activity) &&
      (!conditions.cost || item.cost === 0) &&
      (!conditions.conditions?.includes("no_card") || !item.card) &&
      (conditions.indoor === undefined || item.indoor === conditions.indoor) &&
      (!conditions.date || item.weekend) &&
      (!conditions.audience || item.child) &&
      (!conditions.locationMode || item.mode === conditions.locationMode),
  );
}
