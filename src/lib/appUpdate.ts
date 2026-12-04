import { useEffect, useState } from 'react';
import { buildShareUrl } from './shareUrl';

export const appScript = (html: string): string | null =>
  html.match(/<script\b[^>]*\bsrc="(\/assets\/[^"]+\.js)"/)?.[1] ?? null;

export const currentAppScript = (doc: Document = document): string | null =>
  doc
    .querySelector<HTMLScriptElement>('script[src^="/assets/"]')
    ?.getAttribute('src') ?? null;

export const useAppUpdate = (): boolean => {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const container = navigator.serviceWorker;
    if (!container) return;

    const check = () => {
      if (!container.controller) return;
      fetch('/index.html')
        .then((r) => (r.ok ? r.text() : null))
        .then((html) => {
          const next = html === null ? null : appScript(html);
          const current = currentAppScript();
          if (next && current && next !== current) setReady(true);
        })
        // Offline or mid-deploy: the next launch runs the new build anyway.
        .catch(() => undefined);
    };

    // If a new worker takes control before the effect subscribes, that page shows no banner; the next launch runs the new build anyway (IS-2).
    container.addEventListener('controllerchange', check);

    const checkOnVisible = () => {
      if (document.visibilityState === 'visible') {
        void container
          .getRegistration()
          .then((registration) => registration?.update())
          // An update check offline rejects; nothing to do.
          .catch(() => undefined);
      }
    };
    document.addEventListener('visibilitychange', checkOnVisible);

    return () => {
      container.removeEventListener('controllerchange', check);
      document.removeEventListener('visibilitychange', checkOnVisible);
    };
  }, []);

  return ready;
};

export const applyUpdate = (
  values: readonly string[],
  reload: () => void = () => window.location.reload(),
): void => {
  window.history.replaceState(null, '', buildShareUrl(values));
  reload();
};
