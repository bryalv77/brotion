import { createMiddleware } from "hono/factory";
import { getCookie } from "hono/cookie";
import { verifyAccessToken } from "../security/jwt.js";
import { findUserById } from "../modules/users/users.service.js";
import { verifyTurnstile } from "../security/turnstile.js";
import { env } from "../config/env.js";
import { ACCESS_COOKIE } from "../security/cookies.js";
import { forbidden, unauthorized } from "../utils/errors.js";
import type { AppEnv } from "./types.js";
import type { User } from "@prisma/client";

/** Mutating requests must carry the CSRF header. */
export const csrfGuard = createMiddleware<AppEnv>(async (c, next) => {
  if (c.req.header("X-Requested-With") !== "XMLHttpRequest") {
    throw forbidden("Missing required security header.");
  }
  await next();
});

/**
 * Web clients must pass Cloudflare Turnstile when a secret is configured.
 * shortcut: native apps are exempt by a header anyone can send, rate-limit auth or add a native challenge if bots use it.
 */
export const turnstileGuard = createMiddleware<AppEnv>(async (c, next) => {
  if (env.TURNSTILE_SECRET_KEY && c.req.header("X-Client-Platform") !== "native") {
    const ok = await verifyTurnstile(env.TURNSTILE_SECRET_KEY, c.req.header("X-Turnstile-Token"));
    if (!ok) throw forbidden("Couldn't verify that you're human. Please try again.");
  }
  await next();
});

/**
 * The signed token already proves who the caller is; the lookup only confirms
 * the user still exists. Users are never updated or deleted by this app, so a
 * short per-process (per-isolate on Workers) cache saves a DB round trip on
 * nearly every request. Handlers only read `user.id`.
 */
const USER_CACHE_TTL_MS = 60_000;
const USER_CACHE_MAX = 1_000;
const userCache = new Map<string, { user: User; expires: number }>();

async function findUserByIdCached(id: string): Promise<User | null> {
  const now = Date.now();
  const hit = userCache.get(id);
  if (hit && hit.expires > now) return hit.user;
  const user = await findUserById(id);
  if (user) {
    if (userCache.size >= USER_CACHE_MAX) userCache.clear();
    userCache.set(id, { user, expires: now + USER_CACHE_TTL_MS });
  } else {
    userCache.delete(id);
  }
  return user;
}

/** Accept the cookie (web) or a bearer token (native Expo clients). */
export const requireAuth = createMiddleware<AppEnv>(async (c, next) => {
  const authHeader = c.req.header("Authorization");
  const bearer = authHeader?.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : undefined;
  const token = bearer ?? getCookie(c, ACCESS_COOKIE);
  if (!token) throw unauthorized();

  const user = await verifyAccessToken(token)
    .then((payload) => findUserByIdCached(payload.sub))
    .catch(() => null);
  if (!user) throw unauthorized();
  c.set("user", user);
  await next();
});
