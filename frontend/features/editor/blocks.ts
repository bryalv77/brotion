import type { BlockDTO, BlockType, ListItem, RichText, TodoItem } from "@notion-clone/shared";
import {
  joinRunsWithNewline,
  normalizeRuns,
  plainTextOf,
  splitRunsByNewline,
} from "./richText";

let itemCounter = 0;
/** Generate a locally unique id for a row inside a multi-row block (todo / list). */
export function makeItemId(): string {
  itemCounter += 1;
  return `item-${Date.now()}-${itemCounter}`;
}

export interface EditableRowItem {
  id: string;
  runs: RichText[];
  checked?: boolean;
}

/** Build the one plain-text run shape the shared schema expects. */
export function textRun(text: string): RichText {
  return { kind: "text", text };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Sanitize an untrusted rich_text array into valid RichText[] runs. */
export function coerceRichText(runs: unknown): RichText[] {
  if (!Array.isArray(runs)) return [];
  const out: RichText[] = [];
  for (const r of runs) {
    if (!isRecord(r)) continue;
    if (r.kind === "mention" && typeof r.ref_id === "string" && typeof r.label === "string") {
      out.push({
        kind: "mention",
        mention_type: r.mention_type === "user" ? "user" : "page",
        ref_id: r.ref_id,
        label: r.label,
      });
    } else if (r.kind === "link" && typeof r.href === "string" && typeof r.text === "string") {
      out.push({ kind: "link", href: r.href, text: r.text });
    } else if (typeof r.text === "string") {
      const marks = Array.isArray(r.marks)
        ? (r.marks.filter((m): m is string => typeof m === "string") as NonNullable<
            Extract<RichText, { kind: "text" }>["marks"]
          >)
        : undefined;
      out.push({
        kind: "text",
        text: r.text,
        ...(marks && marks.length > 0 ? { marks } : {}),
      });
    }
  }
  return normalizeRuns(out);
}

/** Flatten a RichText[] (or untrusted JSON) into a single display string. */
export function richTextToPlainText(runs: unknown): string {
  if (!Array.isArray(runs)) return "";
  return runs
    .map((run) => {
      if (!isRecord(run)) return "";
      if (run.kind === "mention") {
        return typeof run.label === "string" ? run.label : "";
      }
      return typeof run.text === "string" ? run.text : "";
    })
    .join("");
}

/** Extract editable checklist rows (with inline rich-text marks) from a todo block. */
export function getTodoItems(block: BlockDTO): EditableRowItem[] {
  const c = block.content;
  if (c.type === "todo" && Array.isArray(c.items) && c.items.length > 0) {
    return c.items.map((it, idx) => ({
      id: it.id || `${block.id}-item-${idx}`,
      runs: coerceRichText(it.rich_text),
      checked: Boolean(it.checked),
    }));
  }
  return [
    {
      id: `${block.id}-item-0`,
      runs: blockToRuns(block),
      checked: c.type === "todo" ? Boolean(c.checked) : false,
    },
  ];
}

/** Extract editable list rows (with inline rich-text marks) from a bulleted/numbered list block. */
export function getListItems(block: BlockDTO): EditableRowItem[] {
  const c = block.content;
  if (
    (c.type === "bulleted_list_item" || c.type === "numbered_list_item") &&
    Array.isArray(c.items) &&
    c.items.length > 0
  ) {
    return c.items.map((it, idx) => ({
      id: it.id || `${block.id}-item-${idx}`,
      runs: coerceRichText(it.rich_text),
    }));
  }
  return [
    {
      id: `${block.id}-item-0`,
      runs: blockToRuns(block),
    },
  ];
}

/** Persist non-empty RichText[] (falls back to single empty text run for schema compatibility). */
function persistRuns(runs: RichText[]): RichText[] {
  const cleaned = normalizeRuns(runs);
  return cleaned.length > 0 ? cleaned : [textRun("")];
}

/** Serialize editable checklist items back into a backward-compatible TodoContent object. */
export function todoItemsToContent(
  items: EditableRowItem[],
  existing?: BlockDTO,
): Record<string, unknown> {
  const safe = items.length > 0 ? items : [{ id: makeItemId(), runs: [], checked: false }];
  const dtoItems: TodoItem[] = safe.map((it) => ({
    id: it.id,
    rich_text: persistRuns(it.runs),
    checked: Boolean(it.checked),
  }));
  const old = existing?.content;
  const collapsed = old && old.type === "todo" ? old.collapsed : undefined;
  return {
    type: "todo",
    rich_text: dtoItems[0].rich_text,
    checked: dtoItems[0].checked,
    items: dtoItems,
    ...(collapsed !== undefined ? { collapsed } : {}),
  };
}

/** Serialize editable list items back into a backward-compatible ListContent object. */
export function listItemsToContent(
  type: "bulleted_list_item" | "numbered_list_item",
  items: EditableRowItem[],
  existing?: BlockDTO,
): Record<string, unknown> {
  const safe = items.length > 0 ? items : [{ id: makeItemId(), runs: [] }];
  const dtoItems: ListItem[] = safe.map((it) => ({
    id: it.id,
    rich_text: persistRuns(it.runs),
  }));
  const old = existing?.content;
  const collapsed =
    old && (old.type === "bulleted_list_item" || old.type === "numbered_list_item")
      ? old.collapsed
      : undefined;
  return {
    type,
    rich_text: dtoItems[0].rich_text,
    items: dtoItems,
    ...(collapsed !== undefined ? { collapsed } : {}),
  };
}

/** Extract RichText[] runs from any block, preserving inline marks across conversions. */
export function blockToRuns(block: BlockDTO): RichText[] {
  const c = block.content;
  switch (c.type) {
    case "code":
      return c.text ? [textRun(c.text)] : [];
    case "page_ref":
      return c.title ? [textRun(c.title)] : [];
    case "divider":
    case "table":
    case "database":
      return [];
    case "image":
      return coerceRichText(c.caption);
    case "table_row":
      return normalizeRuns(
        c.cells.flatMap((cell, idx) => (idx > 0 ? [textRun("\t"), ...coerceRichText(cell)] : coerceRichText(cell))),
      );
    case "todo":
      if (Array.isArray(c.items) && c.items.length > 0) {
        return joinRunsWithNewline(c.items.map((it) => coerceRichText(it.rich_text)));
      }
      return coerceRichText(c.rich_text);
    case "bulleted_list_item":
    case "numbered_list_item":
      if (Array.isArray(c.items) && c.items.length > 0) {
        return joinRunsWithNewline(c.items.map((it) => coerceRichText(it.rich_text)));
      }
      return coerceRichText(c.rich_text);
    default:
      return coerceRichText(c.rich_text);
  }
}

/** Plain-text representation of a block, used for editing and type conversion. */
export function blockToText(block: BlockDTO): string {
  return plainTextOf(blockToRuns(block));
}

/**
 * Produce a valid `content` payload for `type` from styled RichText[] runs.
 * Preserves inline marks (bold, italic, h1–h5) as well as non-text fields
 * carried over from `existing`.
 */
export function richTextToContent(
  type: BlockType,
  runs: RichText[],
  existing?: BlockDTO,
): Record<string, unknown> {
  const old = existing?.content;
  const rich_text = persistRuns(runs);
  const text = plainTextOf(runs);

  switch (type) {
    case "paragraph":
    case "heading1":
    case "heading2":
    case "heading3":
    case "quote":
      return { type, rich_text };

    case "bulleted_list_item":
    case "numbered_list_item": {
      const lines = splitRunsByNewline(runs);
      const existingItems =
        old && (old.type === "bulleted_list_item" || old.type === "numbered_list_item") && Array.isArray(old.items)
          ? old.items
          : old && old.type === "todo" && Array.isArray(old.items)
            ? old.items
            : undefined;
      const items: EditableRowItem[] = lines.map((lineRuns, idx) => ({
        id: existingItems?.[idx]?.id ?? makeItemId(),
        runs: lineRuns,
      }));
      return listItemsToContent(type, items, existing);
    }

    case "todo": {
      const lines = splitRunsByNewline(runs);
      const existingTodoItems =
        old && old.type === "todo" && Array.isArray(old.items) ? old.items : undefined;
      const existingListItems =
        old && (old.type === "bulleted_list_item" || old.type === "numbered_list_item") && Array.isArray(old.items)
          ? old.items
          : undefined;
      const fallbackChecked = old && old.type === "todo" ? old.checked : false;
      const items: EditableRowItem[] = lines.map((lineRuns, idx) => ({
        id: existingTodoItems?.[idx]?.id ?? existingListItems?.[idx]?.id ?? makeItemId(),
        runs: lineRuns,
        checked: existingTodoItems?.[idx]?.checked ?? (idx === 0 ? fallbackChecked : false),
      }));
      return todoItemsToContent(items, existing);
    }

    case "callout": {
      const icon = old && old.type === "callout" ? old.icon : undefined;
      const color = old && old.type === "callout" ? old.color : undefined;
      return {
        type,
        rich_text,
        ...(icon !== undefined ? { icon } : {}),
        ...(color !== undefined ? { color } : {}),
      };
    }

    case "divider":
      return { type };

    case "code": {
      const language = old && old.type === "code" ? old.language : "plaintext";
      const caption = old && old.type === "code" ? old.caption : undefined;
      return { type, text, language, ...(caption !== undefined ? { caption } : {}) };
    }

    case "image": {
      if (old && old.type === "image") {
        return {
          type,
          url: old.url,
          ...(old.alt !== undefined ? { alt: old.alt } : {}),
          ...(old.mime_type !== undefined ? { mime_type: old.mime_type } : {}),
          ...(old.caption !== undefined ? { caption: old.caption } : {}),
        };
      }
      return { type, url: text };
    }

    case "page_ref": {
      if (old && old.type === "page_ref") {
        return {
          type,
          page_id: old.page_id,
          title: text || old.title,
          ...(old.icon !== undefined ? { icon: old.icon } : {}),
        };
      }
      return { type, page_id: "", title: text || "Untitled" };
    }

    case "database":
      return { type, database_id: old && old.type === "database" ? old.database_id : "" };

    case "table": {
      if (old && old.type === "table") {
        return {
          type,
          column_count: old.column_count,
          has_header_row: old.has_header_row,
        };
      }
      return { type, column_count: 1, has_header_row: false };
    }

    case "table_row": {
      if (old && old.type === "table_row") {
        return { type, cells: old.cells };
      }
      return { type, cells: [rich_text] };
    }
  }
}

/** Produce a valid `content` payload for `type` from plain text. */
export function textToContent(
  type: BlockType,
  text: string,
  existing?: BlockDTO,
): Record<string, unknown> {
  return richTextToContent(type, text ? [textRun(text)] : [], existing);
}

/** Body fragment for `createBlock` ({ type, content }). */
export function makeBlock(type: BlockType, text = ""): Record<string, unknown> {
  return { type, content: textToContent(type, text) };
}
