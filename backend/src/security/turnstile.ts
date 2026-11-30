/** Ask Cloudflare whether a Turnstile token is genuine. Throws if Cloudflare can't be reached. */
export async function verifyTurnstile(secret: string, token: string | undefined): Promise<boolean> {
  if (!token) return false;
  const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    body: new URLSearchParams({ secret, response: token }),
    signal: AbortSignal.timeout(10_000),
  });
  const result = (await res.json()) as { success?: boolean };
  return result.success === true;
}
