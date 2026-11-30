import { test, expect, request as pwRequest } from "@playwright/test";
import { API, CSRF_HEADER, HEADERS, makePage, makeWorkspace, register, uniqueEmail } from "./helpers.js";

test("attach any file: download headers, access checks, delete", async ({ request, baseURL }) => {
  await register(request, uniqueEmail("owner"));
  const pageId = await makePage(request, await makeWorkspace(request));
  const upload = (ctx: typeof request, name: string, mimeType: string) =>
    ctx.post(`${API}/files`, {
      multipart: { file: { name, mimeType, buffer: Buffer.from("data") }, page_id: pageId },
      headers: CSRF_HEADER,
    });
  const list = async () =>
    (await (await request.get(`${API}/pages/${pageId}/attachments`)).json()).data.attachments;

  // Active content and unknown or missing extensions are stored, but only ever downloaded.
  for (const [name, mime] of [
    ["évil.html", "text/html"],
    ["x.svg", "image/svg+xml"],
    ["noext", "application/octet-stream"],
    ["a.b c", "application/octet-stream"],
  ]) {
    const res = await upload(request, name, mime);
    expect(res.status(), name).toBe(201);
    const served = await request.get(new URL((await res.json()).data.attachment.url).pathname);
    expect(served.status(), name).toBe(200);
    expect(served.headers()["content-disposition"]).toMatch(/^attachment/);
    expect(served.headers()["x-content-type-options"]).toBe("nosniff");
    expect(served.headers()["content-type"]).not.toContain("html");
  }

  const icon = (await (await upload(request, "icon.png", "image/png")).json()).data.attachment;
  await request.patch(`${API}/pages/${pageId}`, { data: { icon: icon.url }, headers: HEADERS });
  const files = await list();
  expect(files).toHaveLength(4);

  const path = new URL(files[0].url).pathname;
  const stranger = await pwRequest.newContext({ baseURL });
  await register(stranger, uniqueEmail("stranger"));
  expect((await stranger.get(path)).status()).toBe(403);
  expect((await upload(stranger, "x.txt", "text/plain")).status()).toBe(403);
  const del = `${API}/pages/${pageId}/attachments/${files[0].id}`;
  expect((await stranger.delete(del, { headers: CSRF_HEADER })).status()).toBe(403);
  await stranger.dispose();

  expect((await request.delete(del, { headers: CSRF_HEADER })).status()).toBe(204);
  expect((await request.get(path)).status()).toBe(404);
  expect(await list()).toHaveLength(3);
});
