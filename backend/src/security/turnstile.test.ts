import test from "node:test";
import assert from "node:assert/strict";
import { Hono } from "hono";

process.env.DATABASE_URL ??= "postgresql://localhost:5432/unused";
process.env.TURNSTILE_SECRET_KEY = "secret";

test("turnstileGuard rejects web requests without a token Cloudflare accepts", async (t) => {
  const { turnstileGuard } = await import("../http/middleware.js");
  const { errorResponse } = await import("../http/http.js");
  const verify = t.mock.method(globalThis, "fetch", async (_url: unknown, init?: RequestInit) => {
    const body = init?.body as URLSearchParams;
    assert.equal(body.get("secret"), "secret");
    return Response.json({ success: body.get("response") === "good" });
  });
  const app = new Hono();
  app.onError((err, c) => errorResponse(c as never, err));
  app.post("/", turnstileGuard as never, (c) => c.text("ok"));
  const status = async (headers: Record<string, string>) =>
    (await app.request("/", { method: "POST", headers })).status;

  assert.equal(await status({}), 403);
  assert.equal(verify.mock.callCount(), 0);
  assert.equal(await status({ "X-Turnstile-Token": "bad" }), 403);
  assert.equal(await status({ "X-Turnstile-Token": "good" }), 200);
  assert.equal(await status({ "X-Client-Platform": "native" }), 200);

  verify.mock.mockImplementation(async () => {
    throw new Error("Cloudflare unreachable");
  });
  assert.equal(await status({ "X-Turnstile-Token": "good" }), 500);
});
