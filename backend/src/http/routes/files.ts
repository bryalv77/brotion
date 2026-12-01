import { Hono } from "hono";
import type { AppEnv } from "../types.js";
import { ok, created, noContent } from "../http.js";
import { requireAuth, csrfGuard } from "../middleware.js";
import { badRequest } from "../../utils/errors.js";
import { deleteAttachment, readUpload, storeUpload } from "../../modules/files/files.service.js";
import { getPrisma } from "../../prisma/client.js";
import { getAccessiblePage } from "../../modules/auth/permissions.service.js";

export const filesRoutes = new Hono<AppEnv>();

filesRoutes.post("/", requireAuth, csrfGuard, async (c) => {
  const form = await c.req.formData();
  const file = form.get("file");
  if (!file || typeof file === "string") {
    throw badRequest("No file uploaded. Field `file` is required.");
  }
  const pageId = form.get("page_id");
  const blockId = form.get("block_id");
  if (typeof pageId === "string" && pageId) {
    await getAccessiblePage(pageId, c.get("user").id, { minAccess: "EDITOR" });
  }

  const attachment = await storeUpload(c.env.BUCKET, {
    file,
    userId: c.get("user").id,
    origin: new URL(c.req.url).origin,
    pageId: typeof pageId === "string" ? pageId : undefined,
    blockId: typeof blockId === "string" ? blockId : undefined,
  });
  return created(c, { attachment });
});

filesRoutes.get("/:key", requireAuth, async (c) => {
  const { bytes, headers } = await readUpload(c.env.BUCKET, c.req.param("key"), c.get("user").id);
  const total = bytes.byteLength;
  const range = c.req.header("range");

  if (range) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
    if (match && (match[1] !== "" || match[2] !== "")) {
      let start: number;
      let end: number;
      if (match[1] === "") {
        const suffix = Number(match[2]);
        start = Math.max(0, total - suffix);
        end = total - 1;
      } else {
        start = Number(match[1]);
        end = match[2] === "" ? total - 1 : Math.min(Number(match[2]), total - 1);
      }
      if (!Number.isFinite(start) || !Number.isFinite(end) || start >= total || start > end) {
        return new Response(null, {
          status: 416,
          headers: { ...headers, "Content-Range": `bytes */${total}` },
        });
      }
      const chunk = bytes.slice(start, end + 1);
      return new Response(chunk, {
        status: 206,
        headers: {
          ...headers,
          "Content-Range": `bytes ${start}-${end}/${total}`,
          "Content-Length": String(chunk.byteLength),
        },
      });
    }
  }

  return new Response(bytes, {
    headers: { ...headers, "Content-Length": String(total) },
  });
});

/** GET /pages/:pageId/attachments — mounted by app.ts from this module. */
export const attachmentsRoutes = new Hono<AppEnv>();

attachmentsRoutes.get("/", requireAuth, async (c) => {
  const { page } = await getAccessiblePage(c.req.param("pageId")!, c.get("user").id, {
    minAccess: "VIEWER",
  });

  const attachments = await getPrisma().attachment.findMany({
    // The page's own icon is stored as an attachment too; it is not one the user attached.
    where: { page_id: page.id, NOT: { url: page.icon ?? "" } },
    orderBy: { created_at: "desc" },
    select: {
      id: true,
      file_name: true,
      mime_type: true,
      size_bytes: true,
      url: true,
      created_at: true,
    },
  });

  return ok(c, { attachments });
});

attachmentsRoutes.delete("/:attachmentId", requireAuth, csrfGuard, async (c) => {
  await deleteAttachment(
    c.env.BUCKET,
    c.req.param("pageId")!,
    c.req.param("attachmentId"),
    c.get("user").id,
  );
  return noContent(c);
});
