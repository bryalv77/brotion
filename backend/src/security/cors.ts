/** Web runs on CLIENT_ORIGIN (comma-separated); localhost dev servers and origin-less native clients are always allowed. */
export function isAllowedOrigin(origin: string | undefined, clientOrigin: string | undefined): boolean {
  return Boolean(
    !origin ||
    origin === "null" ||
    clientOrigin?.split(",").includes(origin) ||
    /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)
  );
}
