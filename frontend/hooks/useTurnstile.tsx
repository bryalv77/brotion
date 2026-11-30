/** Turnstile needs a browser, so the native apps skip it. Web: useTurnstile.web.tsx. */
export function useTurnstile() {
  return {
    token: undefined as string | undefined,
    pending: false,
    reset: () => {},
    widget: null as React.ReactNode,
  };
}
