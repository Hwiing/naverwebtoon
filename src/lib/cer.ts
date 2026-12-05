export type EditKind = "equal" | "substitute" | "delete" | "insert";
export interface Edit {
  kind: EditKind;
  reference: string;
  prediction: string;
}

export function normalizeTranscript(text: string, ignoreSpaces = false) {
  const normalized = text.normalize("NFC").replace(/\s+/gu, " ").trim();
  return ignoreSpaces ? normalized.replace(/\s/gu, "") : normalized;
}

export function characterErrorRate(
  reference: string,
  prediction: string,
  ignoreSpaces = false,
) {
  const expected = Array.from(normalizeTranscript(reference, ignoreSpaces));
  const actual = Array.from(normalizeTranscript(prediction, ignoreSpaces));
  if (expected.length > 800 || actual.length > 800)
    throw new RangeError("각 전사문은 800자 이내로 입력해 주세요.");
  const columns = actual.length + 1;
  const costs = new Uint16Array((expected.length + 1) * columns);
  for (let i = 0; i <= expected.length; i++) costs[i * columns] = i;
  for (let j = 0; j <= actual.length; j++) costs[j] = j;
  for (let i = 1; i <= expected.length; i++) {
    for (let j = 1; j <= actual.length; j++) {
      costs[i * columns + j] = Math.min(
        costs[(i - 1) * columns + j]! + 1,
        costs[i * columns + j - 1]! + 1,
        costs[(i - 1) * columns + j - 1]! +
          Number(expected[i - 1] !== actual[j - 1]),
      );
    }
  }
  const edits: Edit[] = [];
  let i = expected.length,
    j = actual.length;
  while (i > 0 || j > 0) {
    const cost = costs[i * columns + j]!;
    if (
      i > 0 &&
      j > 0 &&
      cost ===
        costs[(i - 1) * columns + j - 1]! +
          Number(expected[i - 1] !== actual[j - 1])
    ) {
      edits.push({
        kind: expected[i - 1] === actual[j - 1] ? "equal" : "substitute",
        reference: expected[--i]!,
        prediction: actual[--j]!,
      });
    } else if (i > 0 && cost === costs[(i - 1) * columns + j]! + 1) {
      edits.push({ kind: "delete", reference: expected[--i]!, prediction: "" });
    } else {
      edits.push({ kind: "insert", reference: "", prediction: actual[--j]! });
    }
  }
  edits.reverse();
  const substitutions = edits.filter(
    (edit) => edit.kind === "substitute",
  ).length;
  const deletions = edits.filter((edit) => edit.kind === "delete").length;
  const insertions = edits.filter((edit) => edit.kind === "insert").length;
  const errors = substitutions + deletions + insertions;
  return {
    edits,
    substitutions,
    deletions,
    insertions,
    errors,
    characters: expected.length,
    rate: expected.length ? (errors / expected.length) * 100 : null,
  };
}
