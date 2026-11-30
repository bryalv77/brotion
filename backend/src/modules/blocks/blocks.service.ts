import type { Prisma, BlockType } from "@prisma/client";
import { getPrisma } from "../../prisma/client.js";
import { getAccessiblePage, MAX_TREE_DEPTH } from "../auth/permissions.service.js";
import { toBlockDTO } from "../pages/pages.dto.js";
import { refreshPageContentText } from "../pages/pages.service.js";
import {
  computeOrder,
  gapTooSmall,
  renormalize,
  type Anchor,
} from "@notion-clone/shared";
import { badRequest, notFound, unprocessableEntity } from "../../utils/errors.js";

/**
 * Block business rules: creation (with computed order), update, delete
 * (cascades children), and reorder/reparent with a cycle guard.
 */

/** Resolve sibling anchors from before_id/after_id within a page+parent scope. */
async function resolveAnchors(
  pageId: string,
  parentId: string | null,
  beforeId?: string,
  afterId?: string,
): Promise<{ before: Anchor | null; after: Anchor | null }> {
  const ids = [beforeId, afterId].filter(Boolean) as string[];
  if (ids.length === 0) return { before: null, after: null };

  const rows = await getPrisma().block.findMany({
    where: { id: { in: ids }, page_id: pageId, parent_block_id: parentId },
    select: { id: true, order: true },
  });
  const byId = new Map(rows.map((r) => [r.id, r.order] as const));

  const before =
    beforeId && byId.has(beforeId)
      ? { id: beforeId, order: byId.get(beforeId)! }
      : null;
  const after =
    afterId && byId.has(afterId)
      ? { id: afterId, order: byId.get(afterId)! }
      : null;
  return { before, after };
}

/** Create a block, computing `order` from anchors if omitted. */
export async function createBlock(
  pageId: string,
  userId: string,
  input: {
    type: string;
    content: Record<string, unknown>;
    parent_block_id?: string | null;
    order?: number;
    before_id?: string;
    after_id?: string;
  },
) {
  // Access check and parent lookup are independent: run them together.
  const [, parent] = await Promise.all([
    getAccessiblePage(pageId, userId, { minAccess: "EDITOR" }),
    input.parent_block_id
      ? getPrisma().block.findUnique({
          where: { id: input.parent_block_id },
          select: { page_id: true },
        })
      : null,
  ]);

  // Validate a parent block (if any) belongs to this page.
  let parentId: string | null = null;
  if (input.parent_block_id) {
    if (!parent || parent.page_id !== pageId) {
      throw badRequest("Invalid parent block.");
    }
    parentId = input.parent_block_id;
  }

  // Compute order.
  let order = input.order;
  if (order === undefined) {
    const [siblings, { before, after }] = await Promise.all([
      getPrisma().block.findMany({
        where: { page_id: pageId, parent_block_id: parentId },
        orderBy: [{ order: "asc" }],
        select: { id: true, order: true },
      }),
      resolveAnchors(pageId, parentId, input.before_id, input.after_id),
    ]);
    try {
      order = computeOrder(before, after, siblings);
    } catch {
      throw badRequest("Invalid before/after anchors.");
    }
  }

  const block = await getPrisma().block.create({
    data: {
      page_id: pageId,
      parent_block_id: parentId,
      type: input.type as BlockType,
      content: input.content as Prisma.InputJsonValue,
      order,
      created_by: userId,
    },
  });
  await refreshPageContentText(pageId);
  return toBlockDTO(block);
}

/** List a page's blocks ordered by `order`. */
export async function listBlocks(pageId: string, userId: string) {
  const [, blocks] = await Promise.all([
    getAccessiblePage(pageId, userId),
    getPrisma().block.findMany({
      where: { page_id: pageId },
      orderBy: [{ order: "asc" }, { created_at: "asc" }],
    }),
  ]);
  return blocks.map(toBlockDTO);
}

/** Update a block's content/type. */
export async function updateBlock(
  blockId: string,
  userId: string,
  input: { content?: Record<string, unknown>; type?: string },
) {
  const block = await loadBlockInAccessiblePage(blockId, userId);
  const data: Prisma.BlockUpdateInput = {};
  if (input.type) data.type = input.type as BlockType;
  if (input.content) data.content = input.content as Prisma.InputJsonValue;

  const updated = await getPrisma().block.update({
    where: { id: block.id },
    data,
  });
  await refreshPageContentText(block.page_id);
  return toBlockDTO(updated);
}

/** Delete a block (cascades its children via the FK). */
export async function deleteBlock(blockId: string, userId: string): Promise<void> {
  const block = await loadBlockInAccessiblePage(blockId, userId);
  await getPrisma().block.delete({ where: { id: block.id } });
  await refreshPageContentText(block.page_id);
}

/**
 * Reorder (and optionally reparent) a block. Computes a new `order` between
 * the given anchors under `new_parent_block_id` (default: current parent).
 *
 * Cycle guard: if reparenting would make the block a descendant of itself,
 * throws 422.
 */
export async function reorderBlock(
  pageId: string,
  userId: string,
  input: {
    block_id: string;
    before_id?: string;
    after_id?: string;
    new_parent_block_id?: string | null;
  },
) {
  const [, block] = await Promise.all([
    getAccessiblePage(pageId, userId, { minAccess: "EDITOR" }),
    getPrisma().block.findUnique({ where: { id: input.block_id } }),
  ]);
  if (!block || block.page_id !== pageId) throw notFound("Block not found.");

  const newParentId =
    input.new_parent_block_id !== undefined
      ? input.new_parent_block_id
      : block.parent_block_id;

  // Cycle guard: new parent must not be the block itself or one of its descendants.
  if (newParentId) {
    if (newParentId === block.id) {
      throw unprocessableEntity("A block cannot be its own parent.", {
        code: "CYCLE",
      });
    }
    if (await isDescendant(block.id, newParentId)) {
      throw unprocessableEntity("Reparenting would create a cycle.", {
        code: "CYCLE",
      });
    }
    // Validate the new parent belongs to this page.
    const parent = await getPrisma().block.findUnique({
      where: { id: newParentId },
      select: { page_id: true },
    });
    if (!parent || parent.page_id !== pageId) {
      throw badRequest("Invalid new parent block.");
    }
  }

  // Compute new order among the (new) parent's children.
  const [siblings, { before, after }] = await Promise.all([
    getPrisma().block.findMany({
      where: {
        page_id: pageId,
        parent_block_id: newParentId,
        id: { not: block.id },
      },
      orderBy: [{ order: "asc" }],
      select: { id: true, order: true },
    }),
    resolveAnchors(pageId, newParentId, input.before_id, input.after_id),
  ]);
  let newOrder: number;
  try {
    newOrder = computeOrder(before, after, siblings);
  } catch {
    throw badRequest("Invalid before/after anchors.");
  }

  // Renormalize if the chosen gap is too small (defensive).
  if (before && after && gapTooSmall(before, after)) {
    const orderedIds = siblings
      .filter((s) => s.id !== block.id)
      .map((s) => s.id);
    const norm = renormalize(orderedIds);
    const updated = await getPrisma().$transaction(async (tx) => {
      for (const [id, ord] of norm) {
        await tx.block.update({ where: { id }, data: { order: ord } });
      }
      // Place the moved block at the (now integer-spaced) midpoint.
      return tx.block.update({
        where: { id: block.id },
        data: { parent_block_id: newParentId, order: newOrder },
      });
    });
    return toBlockDTO(updated);
  }

  const updated = await getPrisma().block.update({
    where: { id: block.id },
    data: { parent_block_id: newParentId, order: newOrder },
  });
  return toBlockDTO(updated);
}

// ── helpers ──────────────────────────────────────────────────────────────────

async function loadBlockInAccessiblePage(blockId: string, userId: string) {
  const block = await getPrisma().block.findUnique({
    where: { id: blockId },
    select: { id: true, page_id: true },
  });
  if (!block) throw notFound("Block not found.");
  // Reuses the page-access check (membership).
  await getAccessiblePage(block.page_id, userId, { minAccess: "EDITOR" });
  return block;
}

/**
 * Is `candidateParentId` a descendant of `blockId`? Walk up the candidate's
 * ancestor chain; if we hit `blockId`, reparenting would form a cycle.
 */
async function isDescendant(blockId: string, candidateParentId: string): Promise<boolean> {
  if (candidateParentId === blockId) return true;
  // One recursive query instead of one per level (depth-capped for cycles).
  const [row] = await getPrisma().$queryRaw<Array<{ hit: boolean }>>`
    WITH RECURSIVE chain(id, parent_block_id, depth) AS (
      SELECT id, parent_block_id, 0 FROM blocks WHERE id = ${candidateParentId}
      UNION ALL
      SELECT b.id, b.parent_block_id, c.depth + 1
      FROM blocks b JOIN chain c ON b.id = c.parent_block_id
      WHERE c.depth < ${MAX_TREE_DEPTH} AND c.id <> ${blockId}
    )
    SELECT EXISTS (SELECT 1 FROM chain WHERE id = ${blockId}) AS hit
  `;
  return Boolean(row?.hit);
}
