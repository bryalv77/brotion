import type { WorkspaceRole, PageAccess } from "@prisma/client";
import { getPrisma } from "../../prisma/client.js";
import { forbidden, notFound } from "../../utils/errors.js";

/**
 * Permission helpers shared by workspaces/pages/blocks/search/files/comments.
 *
 * Access model (composes Task 3's workspace-only model with Task 4's page-level
 * permissions):
 *
 * 1. Workspace membership → implicit EDITOR (OWNER = OWNER on all pages).
 * 2. Explicit page permissions (per-user or public-link) on this page or any
 *    ancestor with `inherit=true` → take the highest.
 * 3. Combine: the effective access is the highest of (workspace role mapping,
 *    explicit permission). No access at all → 403.
 */

/** Rank access levels for comparison (higher = more permission). */
const ACCESS_RANK: Record<PageAccess, number> = {
  VIEWER: 1,
  EDITOR: 2,
  OWNER: 3,
};

/** Map a workspace role to the implicit page access it grants. */
function roleToAccess(role: WorkspaceRole): PageAccess {
  if (role === "OWNER") return "OWNER";
  return "EDITOR"; // ADMIN + MEMBER → EDITOR on pages
}

/** Resolve the user's role in a workspace, or throw 403 if not a member. */
export async function assertWorkspaceMember(
  workspaceId: string,
  userId: string,
): Promise<WorkspaceRole> {
  const membership = await getPrisma().workspaceMember.findUnique({
    where: { workspace_id_user_id: { workspace_id: workspaceId, user_id: userId } },
    select: { role: true },
  });
  if (!membership) throw forbidden("You are not a member of this workspace.");
  return membership.role;
}

/** Resolve a workspace by id, confirming membership. Throws 404/403. */
export async function getAccessibleWorkspace(workspaceId: string, userId: string) {
  const role = await assertWorkspaceMember(workspaceId, userId);
  const workspace = await getPrisma().workspace.findUnique({
    where: { id: workspaceId },
  });
  if (!workspace) throw notFound("Workspace not found.");
  return { workspace, role };
}

/** Max depth followed when walking parent chains (also bounds pre-existing cycles). */
export const MAX_TREE_DEPTH = 256;

const RANK_TO_ACCESS: Record<number, PageAccess> = { 1: "VIEWER", 2: "EDITOR", 3: "OWNER" };

/**
 * Resolve a user's effective PageAccess to a page, composing workspace
 * membership with explicit page permissions (including inherited ones from
 * ancestors). Returns null if the user has no access at all.
 *
 * One round trip: a recursive CTE walks the ancestor chain in the database
 * instead of one query per level.
 */
export async function resolveEffectiveAccess(
  pageId: string,
  userId: string,
): Promise<PageAccess | null> {
  const [row] = await getPrisma().$queryRaw<
    Array<{ found: boolean; role: WorkspaceRole | null; perm_rank: number | null }>
  >`
    WITH RECURSIVE chain(id, parent_id, depth) AS (
      SELECT id, parent_id, 0 FROM pages WHERE id = ${pageId}
      UNION ALL
      SELECT p.id, p.parent_id, c.depth + 1
      FROM pages p JOIN chain c ON p.id = c.parent_id
      WHERE c.depth < ${MAX_TREE_DEPTH}
    )
    SELECT
      EXISTS (SELECT 1 FROM chain) AS found,
      (SELECT m.role::text FROM pages pg
         JOIN workspace_members m ON m.workspace_id = pg.workspace_id
        WHERE pg.id = ${pageId} AND m.user_id = ${userId}) AS role,
      (SELECT MAX(CASE pp.access::text WHEN 'OWNER' THEN 3 WHEN 'EDITOR' THEN 2 ELSE 1 END)::int
         FROM page_permissions pp JOIN chain c ON pp.page_id = c.id
        WHERE pp.user_id = ${userId} AND (c.depth = 0 OR pp.inherit)) AS perm_rank
  `;
  if (!row?.found) return null;

  // 1. Workspace membership. 2. Explicit (possibly inherited) permissions.
  let best: PageAccess | null = row.role ? roleToAccess(row.role) : null;
  const perm = row.perm_rank ? RANK_TO_ACCESS[Number(row.perm_rank)] : undefined;
  if (perm && (best === null || ACCESS_RANK[perm] > ACCESS_RANK[best])) best = perm;
  return best;
}

/**
 * Load a page and confirm the caller has at least `minAccess` (default VIEWER).
 * Throws 404 if the page doesn't exist, 403 if insufficient access.
 */
export async function getAccessiblePage(
  pageId: string,
  userId: string,
  opts: { includeDeleted?: boolean; minAccess?: PageAccess } = {},
) {
  const minAccess = opts.minAccess ?? "VIEWER";
  // Independent queries: run them concurrently, then check in the original order.
  const [page, access] = await Promise.all([
    getPrisma().page.findUnique({ where: { id: pageId } }),
    resolveEffectiveAccess(pageId, userId),
  ]);
  if (!page) throw notFound("Page not found.");
  if (page.is_deleted && !opts.includeDeleted) throw notFound("Page not found.");

  if (access === null) throw forbidden("You don't have access to this page.");
  if (ACCESS_RANK[access] < ACCESS_RANK[minAccess]) {
    throw forbidden(`This action requires ${minAccess} access.`);
  }
  return { page, access };
}

/** True for OWNER (only owners can manage permissions / permanently delete). */
export function isOwner(role: WorkspaceRole): boolean {
  return role === "OWNER";
}
