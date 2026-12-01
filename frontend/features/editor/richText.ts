import type { RichText, TextMark } from "@notion-clone/shared";

export type HeadingMark = "h1" | "h2" | "h3" | "h4" | "h5";

export const HEADING_MARKS: readonly HeadingMark[] = ["h1", "h2", "h3", "h4", "h5"];

export const HEADING_STYLES: Record<
  HeadingMark,
  { fontSize: number; lineHeight: number; fontWeight: "600" | "700" }
> = {
  h1: { fontSize: 34, lineHeight: 42, fontWeight: "700" },
  h2: { fontSize: 29, lineHeight: 37, fontWeight: "600" },
  h3: { fontSize: 25, lineHeight: 33, fontWeight: "600" },
  h4: { fontSize: 22, lineHeight: 30, fontWeight: "600" },
  h5: { fontSize: 20, lineHeight: 28, fontWeight: "600" },
};

export function isHeadingMark(mark: TextMark): mark is HeadingMark {
  return (HEADING_MARKS as readonly string[]).includes(mark);
}

export function runText(run: RichText): string {
  if (run.kind === "mention") return run.label ?? "";
  return run.text ?? "";
}

export function plainTextOf(runs: readonly RichText[]): string {
  return runs.map(runText).join("");
}

function marksKey(marks?: readonly TextMark[]): string {
  if (!marks || marks.length === 0) return "";
  return [...new Set(marks)].sort().join(",");
}

function cleanMarks(marks?: readonly TextMark[]): TextMark[] | undefined {
  if (!marks || marks.length === 0) return undefined;
  const unique = [...new Set(marks)].sort() as TextMark[];
  return unique.length > 0 ? unique : undefined;
}

/** Drop empty text runs and coalesce adjacent text runs with identical marks. */
export function normalizeRuns(runs: readonly RichText[]): RichText[] {
  const out: RichText[] = [];
  for (const run of runs) {
    if (run.kind === "text") {
      if (!run.text) continue;
      const marks = cleanMarks(run.marks);
      const prev = out[out.length - 1];
      if (prev && prev.kind === "text" && marksKey(prev.marks) === marksKey(marks)) {
        out[out.length - 1] = {
          kind: "text",
          text: prev.text + run.text,
          ...(marks ? { marks } : {}),
        };
      } else {
        out.push({ kind: "text", text: run.text, ...(marks ? { marks } : {}) });
      }
    } else {
      out.push(run);
    }
  }
  return out;
}

/** Extract runs covering plain-text offsets [start, end). */
export function sliceRuns(runs: readonly RichText[], start: number, end: number): RichText[] {
  if (start >= end) return [];
  const out: RichText[] = [];
  let pos = 0;
  for (const run of runs) {
    const text = runText(run);
    const runStart = pos;
    const runEnd = pos + text.length;
    pos = runEnd;
    if (runEnd <= start || runStart >= end) continue;
    const localStart = Math.max(0, start - runStart);
    const localEnd = Math.min(text.length, end - runStart);
    const slice = text.slice(localStart, localEnd);
    if (!slice) continue;
    if (run.kind === "text") {
      out.push({
        kind: "text",
        text: slice,
        ...(run.marks && run.marks.length > 0 ? { marks: [...run.marks] } : {}),
      });
    } else if (localStart === 0 && localEnd === text.length) {
      out.push(run);
    } else {
      out.push({ kind: "text", text: slice });
    }
  }
  return out;
}

function marksAt(runs: readonly RichText[], charIndex: number): TextMark[] | undefined {
  let pos = 0;
  for (const run of runs) {
    const len = runText(run).length;
    if (charIndex >= pos && charIndex < pos + len) {
      return run.kind === "text" ? cleanMarks(run.marks) : undefined;
    }
    pos += len;
  }
  return undefined;
}

/** Insert/replace range [start, end) with plain text while inheriting surrounding marks. */
export function replaceRangeWithText(
  runs: readonly RichText[],
  start: number,
  end: number,
  inserted: string,
): RichText[] {
  const plain = plainTextOf(runs);
  const s = Math.max(0, Math.min(start, plain.length));
  const e = Math.max(s, Math.min(end, plain.length));
  const before = sliceRuns(runs, 0, s);
  const after = sliceRuns(runs, e, plain.length);
  if (!inserted) return normalizeRuns([...before, ...after]);

  let inherited = s > 0 ? marksAt(runs, s - 1) : marksAt(runs, 0);
  // Starting a new line after a heading run resets heading level so the new line is normal body text.
  if (inserted.startsWith("\n") && inherited) {
    inherited = cleanMarks(inherited.filter((m) => !isHeadingMark(m)));
  }

  return normalizeRuns([
    ...before,
    { kind: "text", text: inserted, ...(inherited ? { marks: inherited } : {}) },
    ...after,
  ]);
}

/**
 * Reconcile a plain-text edit (from TextInput onChangeText or contentEditable input)
 * back onto styled RichText runs, preserving existing marks outside the edited span.
 */
export function applyTextDiff(runs: readonly RichText[], nextPlain: string): RichText[] {
  const oldPlain = plainTextOf(runs);
  if (oldPlain === nextPlain) return [...runs];

  let prefix = 0;
  const minLen = Math.min(oldPlain.length, nextPlain.length);
  while (prefix < minLen && oldPlain[prefix] === nextPlain[prefix]) {
    prefix += 1;
  }

  let suffix = 0;
  while (
    suffix < oldPlain.length - prefix &&
    suffix < nextPlain.length - prefix &&
    oldPlain[oldPlain.length - 1 - suffix] === nextPlain[nextPlain.length - 1 - suffix]
  ) {
    suffix += 1;
  }

  const oldEnd = oldPlain.length - suffix;
  const inserted = nextPlain.slice(prefix, nextPlain.length - suffix);
  return replaceRangeWithText(runs, prefix, oldEnd, inserted);
}

/** Toggle bold, italic, or a mutually exclusive heading level (h1–h5) across [start, end). */
export function toggleMarkInRange(
  runs: readonly RichText[],
  start: number,
  end: number,
  mark: TextMark,
): RichText[] {
  const plain = plainTextOf(runs);
  const s = Math.max(0, Math.min(start, plain.length));
  const e = Math.max(s, Math.min(end, plain.length));
  if (s >= e) return [...runs];

  const before = sliceRuns(runs, 0, s);
  const middle = sliceRuns(runs, s, e);
  const after = sliceRuns(runs, e, plain.length);

  const textRuns = middle.filter((r) => r.kind === "text");
  const allHaveMark =
    textRuns.length > 0 && textRuns.every((r) => Boolean(r.marks?.includes(mark)));

  const updatedMiddle: RichText[] = middle.map((run) => {
    if (run.kind !== "text") return run;
    let nextMarks = [...(run.marks ?? [])];
    if (isHeadingMark(mark)) {
      nextMarks = nextMarks.filter((m) => !isHeadingMark(m));
      if (!allHaveMark) nextMarks.push(mark);
    } else if (allHaveMark) {
      nextMarks = nextMarks.filter((m) => m !== mark);
    } else if (!nextMarks.includes(mark)) {
      nextMarks.push(mark);
    }
    const cleaned = cleanMarks(nextMarks);
    return { kind: "text", text: run.text, ...(cleaned ? { marks: cleaned } : {}) };
  });

  return normalizeRuns([...before, ...updatedMiddle, ...after]);
}

/** Return the set of marks active across the entire non-empty range [start, end). */
export function activeMarksInRange(
  runs: readonly RichText[],
  start: number,
  end: number,
): Set<TextMark> {
  const active = new Set<TextMark>();
  if (start >= end) return active;
  const middle = sliceRuns(runs, start, end).filter((r) => r.kind === "text");
  if (middle.length === 0) return active;
  const candidates = middle[0].marks ?? [];
  for (const mark of candidates) {
    if (middle.every((r) => Boolean(r.marks?.includes(mark)))) {
      active.add(mark);
    }
  }
  return active;
}

/** Split runs at a plain-text character offset into [before, after]. */
export function splitRunsAt(runs: readonly RichText[], index: number): [RichText[], RichText[]] {
  const len = plainTextOf(runs).length;
  const i = Math.max(0, Math.min(index, len));
  return [normalizeRuns(sliceRuns(runs, 0, i)), normalizeRuns(sliceRuns(runs, i, len))];
}

/** Split runs on every "\n" character into one RichText[] per line, preserving marks. */
export function splitRunsByNewline(runs: readonly RichText[]): RichText[][] {
  const lines: RichText[][] = [[]];
  for (const run of runs) {
    if (run.kind !== "text") {
      lines[lines.length - 1].push(run);
      continue;
    }
    const parts = run.text.split("\n");
    parts.forEach((part, idx) => {
      if (idx > 0) lines.push([]);
      if (part) {
        lines[lines.length - 1].push({
          kind: "text",
          text: part,
          ...(run.marks && run.marks.length > 0 ? { marks: [...run.marks] } : {}),
        });
      }
    });
  }
  return lines.map(normalizeRuns);
}

/** Join multiple line run arrays with "\n" between them, preserving all marks. */
export function joinRunsWithNewline(lines: readonly RichText[][]): RichText[] {
  const out: RichText[] = [];
  lines.forEach((line, idx) => {
    if (idx > 0) out.push({ kind: "text", text: "\n" });
    out.push(...line);
  });
  return normalizeRuns(out);
}
