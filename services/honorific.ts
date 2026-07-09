/**
 * Best-effort sentence-ending normalization for MT output. The unofficial
 * translation endpoint gives no control over register, so this approximates
 * 한다체 → 합니다체 via ending-pattern rules. Not exhaustive — verified by
 * human review against sample regulatory text (see evidence/task-5-honorific.md),
 * not treated as a correctness guarantee.
 */
const ENDING_RULES: Array<[RegExp, string]> = [
  [/하여야\s*한다$/, "하여야 합니다"],
  [/해야\s*한다$/, "해야 합니다"],
  [/아니다$/, "아닙니다"],
  [/한다$/, "합니다"],
  [/된다$/, "됩니다"],
  [/없다$/, "없습니다"],
  [/있다$/, "있습니다"],
  [/이다$/, "입니다"],
];

function convertSentence(sentence: string): string {
  const trailingPunct = sentence.match(/[.!?]+$/)?.[0] ?? "";
  const core = trailingPunct ? sentence.slice(0, -trailingPunct.length) : sentence;

  for (const [pattern, replacement] of ENDING_RULES) {
    if (pattern.test(core)) {
      return core.replace(pattern, replacement) + trailingPunct;
    }
  }
  return sentence;
}

export function toHonorific(text: string): string {
  return text
    .split(/(?<=[.!?])\s+/)
    .map(convertSentence)
    .join(" ");
}
