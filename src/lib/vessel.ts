const INITIAL = [
  "g",
  "kk",
  "n",
  "d",
  "tt",
  "r",
  "m",
  "b",
  "pp",
  "s",
  "ss",
  "",
  "j",
  "jj",
  "ch",
  "k",
  "t",
  "p",
  "h",
];
const MEDIAL = [
  "a",
  "ae",
  "ya",
  "yae",
  "eo",
  "e",
  "yeo",
  "ye",
  "o",
  "wa",
  "wae",
  "oe",
  "yo",
  "u",
  "wo",
  "we",
  "wi",
  "yu",
  "eu",
  "ui",
  "i",
];
const FINAL = [
  "",
  "k",
  "k",
  "ks",
  "n",
  "nj",
  "nh",
  "t",
  "l",
  "lk",
  "lm",
  "lb",
  "ls",
  "lt",
  "lp",
  "lh",
  "m",
  "p",
  "ps",
  "t",
  "t",
  "ng",
  "t",
  "t",
  "k",
  "t",
  "p",
  "t",
];

export function cleanName(value: string) {
  return value
    .normalize("NFKC")
    .toUpperCase()
    .replace(/[^\p{L}\p{N}]/gu, "");
}

export function romanize(value: string) {
  return Array.from(value)
    .map((character) => {
      const code = character.codePointAt(0)! - 0xac00;
      if (code >= 0 && code < 11172)
        return (
          INITIAL[Math.floor(code / 588)]! +
          MEDIAL[Math.floor((code % 588) / 28)]! +
          FINAL[code % 28]!
        );
      return /[a-z0-9]/i.test(character) ? character.toLowerCase() : "";
    })
    .join("");
}

export function phonetic(value: string) {
  let result = /[가-힣]/.test(value)
    ? romanize(value)
    : cleanName(value).toLowerCase();
  for (const [from, to] of [
    ["ph", "f"],
    ["f", "p"],
    ["v", "b"],
    ["q", "k"],
    ["x", "ks"],
    ["c", "k"],
    ["z", "s"],
    ["w", "u"],
    ["y", "i"],
  ] as const)
    result = result.replaceAll(from, to);
  return result.replace(/([a-z])\1+/g, "$1");
}

// Ratcliff–Obershelp matching blocks, equivalent to the short-name path of
// Python SequenceMatcher used by HarborAI (no autojunk for these inputs).
export function nameSimilarity(left: string, right: string): number {
  if (!left || !right) return 0;
  const match = (a0: number, a1: number, b0: number, b1: number): number => {
    let best = 0,
      ai = a0,
      bi = b0;
    let previous = new Uint16Array(b1 - b0 + 1);
    for (let i = a0; i < a1; i++) {
      const next = new Uint16Array(b1 - b0 + 1);
      for (let j = b0; j < b1; j++) {
        if (left[i] === right[j]) {
          const length = previous[j - b0]! + 1;
          next[j - b0 + 1] = length;
          if (length > best) {
            best = length;
            ai = i - length + 1;
            bi = j - length + 1;
          }
        }
      }
      previous = next;
    }
    return best
      ? best + match(a0, ai, b0, bi) + match(ai + best, a1, bi + best, b1)
      : 0;
  };
  return (
    (2 * match(0, left.length, 0, right.length)) / (left.length + right.length)
  );
}

export interface Vessel {
  id: string;
  name: string;
  tonnage: number;
  flag: string;
  type: string;
}
export const vesselCatalog: Vessel[] = [
  {
    id: "DEMO-01",
    name: "BLUE OCEAN",
    tonnage: 18240,
    flag: "대한민국",
    type: "화물선",
  },
  {
    id: "DEMO-02",
    name: "BLUE ORION",
    tonnage: 18400,
    flag: "파나마",
    type: "화물선",
  },
  {
    id: "DEMO-03",
    name: "BLUE PEARL",
    tonnage: 17950,
    flag: "대한민국",
    type: "유조선",
  },
  {
    id: "DEMO-04",
    name: "OCEAN STAR",
    tonnage: 32100,
    flag: "라이베리아",
    type: "화물선",
  },
  {
    id: "DEMO-05",
    name: "GREEN HORIZON",
    tonnage: 42600,
    flag: "대한민국",
    type: "컨테이너선",
  },
  {
    id: "DEMO-06",
    name: "SUNRISE",
    tonnage: 8120,
    flag: "파나마",
    type: "유조선",
  },
  {
    id: "DEMO-07",
    name: "PACIFIC DREAM",
    tonnage: 26700,
    flag: "라이베리아",
    type: "화물선",
  },
  {
    id: "DEMO-08",
    name: "SEA BREEZE",
    tonnage: 18190,
    flag: "대한민국",
    type: "화물선",
  },
];

export function rankVessels(
  name: string,
  tonnage: number | null,
  usePhonetic: boolean,
  weight = 0.68,
) {
  const korean = /[가-힣]/.test(name);
  const nameWeight = korean && !usePhonetic ? 0.15 : weight;
  return vesselCatalog
    .map((vessel) => {
      const nameScore = nameSimilarity(
        usePhonetic && korean ? phonetic(name) : cleanName(name),
        usePhonetic && korean ? phonetic(vessel.name) : cleanName(vessel.name),
      );
      const validTonnage =
        tonnage !== null && Number.isFinite(tonnage) && tonnage > 0;
      const tonnageScore = validTonnage
        ? Math.exp(
            (-18 * Math.abs(vessel.tonnage - tonnage)) /
              Math.max(vessel.tonnage, tonnage, 1),
          )
        : 0;
      const bonus = validTonnage && vessel.tonnage === tonnage ? 0.015 : 0;
      const score =
        nameWeight * nameScore + (1 - nameWeight) * tonnageScore + bonus;
      return { ...vessel, nameScore, tonnageScore, score };
    })
    .sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
}
