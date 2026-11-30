import { useEffect, useRef, useState } from "react";
import { ErrorBanner } from "@/components/ui";

const SITE_KEY = process.env.EXPO_PUBLIC_TURNSTILE_SITE_KEY;

interface TurnstileApi {
  render: (el: HTMLElement, options: Record<string, unknown>) => string;
  reset: (id: string) => void;
  remove: (id: string) => void;
}

const getApi = () => (window as unknown as { turnstile?: TurnstileApi }).turnstile;

let scriptPromise: Promise<void> | null = null;

function loadScript(): Promise<void> {
  scriptPromise ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    script.onload = () => resolve();
    script.onerror = () => {
      scriptPromise = null;
      script.remove();
      reject(new Error("Turnstile failed to load"));
    };
    document.head.appendChild(script);
  });
  return scriptPromise;
}

/** Cloudflare "are you human" widget. Off when EXPO_PUBLIC_TURNSTILE_SITE_KEY is unset. */
export function useTurnstile() {
  const container = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | undefined>(undefined);
  const [token, setToken] = useState<string>();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!SITE_KEY) return;
    let cancelled = false;
    loadScript()
      .then(() => {
        const api = getApi();
        if (cancelled || !container.current || !api) return;
        widgetId.current = api.render(container.current, {
          sitekey: SITE_KEY,
          size: "flexible",
          callback: (value: string) => setToken(value),
          "expired-callback": () => setToken(undefined),
          "error-callback": () => setToken(undefined),
        });
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
      if (widgetId.current) getApi()?.remove(widgetId.current);
      widgetId.current = undefined;
    };
  }, []);

  return {
    token,
    pending: Boolean(SITE_KEY) && !token,
    /** Tokens are single-use: get a new one after a failed submit. */
    reset: () => {
      setToken(undefined);
      if (widgetId.current) getApi()?.reset(widgetId.current);
    },
    widget: SITE_KEY ? (
      <>
        <div ref={container} />
        <ErrorBanner
          message={
            failed
              ? "The security check couldn't load. Check your connection or ad blocker, then reload."
              : null
          }
        />
      </>
    ) : null,
  };
}
