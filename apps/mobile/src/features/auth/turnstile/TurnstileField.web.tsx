import { useEffect, useRef, useState } from "react";
import { useColorSchemeName } from "@/theme";
import {
  TURNSTILE_HEIGHT,
  TURNSTILE_LABEL,
  type TurnstileFieldProps,
} from "./TurnstileField.types";

type TurnstileApi = {
  render(
    container: HTMLElement,
    options: {
      sitekey: string;
      theme: "light" | "dark";
      size: "flexible";
      appearance: "interaction-only";
      callback: (token: string) => void;
      "error-callback": () => void;
      "expired-callback": () => void;
      "before-interactive-callback": () => void;
      "after-interactive-callback": () => void;
    },
  ): string;
  remove(widgetId: string): void;
};

const PARENT_GAP = 20;

const SCRIPT_SRC =
  "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

let scriptPromise: Promise<TurnstileApi> | null = null;

function turnstileApi(): TurnstileApi | undefined {
  return (window as unknown as { turnstile?: TurnstileApi }).turnstile;
}

function loadScript(): Promise<TurnstileApi> {
  const ready = turnstileApi();
  if (ready) return Promise.resolve(ready);
  scriptPromise ??= new Promise<TurnstileApi>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SCRIPT_SRC;
    script.async = true;
    script.onload = () => {
      const api = turnstileApi();
      if (api) resolve(api);
      else reject(new Error("Turnstile did not load"));
    };
    script.onerror = () => {
      scriptPromise = null;
      reject(new Error("Turnstile did not load"));
    };
    document.head.appendChild(script);
  });
  return scriptPromise;
}

export function TurnstileField({
  siteKey,
  resetSignal,
  onToken,
  onError,
}: TurnstileFieldProps) {
  const scheme = useColorSchemeName();
  const container = useRef<HTMLFieldSetElement>(null);
  const [interactive, setInteractive] = useState(false);
  const callbacks = useRef({ onToken, onError });
  callbacks.current = { onToken, onError };

  useEffect(() => {
    let cancelled = false;
    let widgetId: string | null = null;
    if (resetSignal < 0) return;
    loadScript()
      .then((api) => {
        if (cancelled || !container.current) return;
        widgetId = api.render(container.current, {
          sitekey: siteKey,
          theme: scheme,
          size: "flexible",
          appearance: "interaction-only",
          callback: (token) => callbacks.current.onToken(token),
          "error-callback": () => {
            callbacks.current.onToken(null);
            callbacks.current.onError();
          },
          "expired-callback": () => callbacks.current.onToken(null),
          "before-interactive-callback": () => setInteractive(true),
          "after-interactive-callback": () => setInteractive(false),
        });
      })
      .catch(() => {
        if (!cancelled) callbacks.current.onError();
      });
    return () => {
      cancelled = true;
      setInteractive(false);
      if (widgetId) turnstileApi()?.remove(widgetId);
    };
  }, [siteKey, scheme, resetSignal]);

  return (
    <fieldset
      ref={container}
      data-testid="turnstile"
      aria-label={TURNSTILE_LABEL}
      aria-hidden={!interactive}
      data-interactive={interactive ? "true" : "false"}
      style={{
        minHeight: interactive ? TURNSTILE_HEIGHT : 0,
        height: interactive ? undefined : 0,
        overflow: interactive ? undefined : "hidden",
        width: "100%",
        border: 0,
        margin: 0,
        marginTop: interactive ? 0 : -PARENT_GAP,
        padding: 0,
      }}
    />
  );
}
