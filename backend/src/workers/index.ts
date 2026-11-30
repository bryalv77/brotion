import { PrismaClient } from "@prisma/client";
import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool, neonConfig } from "@neondatabase/serverless";
import pg from "pg";
import type { Env } from "./env.js";
import { initWorkerEnv } from "./env.js";
import { runWithPrisma } from "../prisma/client.js";
import type { AppEnv } from "../http/types.js";
import type { Hono } from "hono";
import { logger } from "../config/logger.js";

/**
 * Cloudflare Workers entrypoint. Bindings are copied into process.env before
 * the app is dynamically imported, because config/env.ts validates them at
 * module load time. Each request gets its own Neon pool/client because Workers
 * forbid reusing I/O objects across requests.
 */
let appPromise: Promise<Hono<AppEnv>> | null = null;

// Without Hyperdrive: plain queries go over a single HTTPS fetch instead of
// opening a WebSocket (TCP + TLS + WS upgrade + Postgres startup/auth) on every
// request. Only interactive transactions (`pool.connect()`) open a WebSocket.
neonConfig.poolQueryViaFetch = true;

export default {
  async fetch(request: Request, bindings: Env, ctx: ExecutionContext): Promise<Response> {
    initWorkerEnv(bindings);

    if (!appPromise) {
      appPromise = import("../http/app.js").then(({ createApp }) =>
        createApp(bindings),
      );
    }
    const app = await appPromise;

    // Hyperdrive (when bound) keeps warm connections to the database next to
    // the Worker, so connecting per request is cheap; otherwise use Neon.
    const pool = bindings.HYPERDRIVE
      ? new pg.Pool({ connectionString: bindings.HYPERDRIVE.connectionString, max: 5 })
      : new Pool({ connectionString: bindings.DATABASE_URL });
    const prisma = new PrismaClient({
      adapter: bindings.HYPERDRIVE
        ? new PrismaPg(pool as pg.Pool)
        : new PrismaNeon(pool as Pool),
    });

    const response = await runWithPrisma(prisma, () =>
      app.fetch(request, bindings, ctx),
    );

    // Close the request-scoped DB resources after the response is streamed.
    ctx.waitUntil(
      prisma
        .$disconnect()
        .finally(() => pool.end())
        .catch((err) => logger.warn({ err }, "Request DB cleanup failed")),
    );

    return response;
  },
};
