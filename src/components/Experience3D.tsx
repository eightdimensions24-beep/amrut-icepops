import { useEffect, useRef } from 'react';
import { images } from '../data/site';
import { canHover, canUse3D, deviceTier } from '../lib/env';
import type { ExperienceApi } from '../three/experience';

/** Lets the flavour explorer ask the 3D scene which pop was clicked. */
export const experienceApi: { current: ExperienceApi | null } = { current: null };

/**
 * Mounts the single page-wide WebGL scene after the page has loaded and the browser is idle.
 * Until then (and forever, if WebGL / motion is unavailable) the static product images show.
 * When the scene is ready, <html> gets the `has-3d` class and the static visuals fade out.
 */
export default function Experience3D() {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    const root = document.documentElement;
    if (!host || !canUse3D()) {
      root.classList.add('no-3d');
      return;
    }
    let cancelled = false;
    let api: ExperienceApi | null = null;
    const fail = (err: unknown) => {
      console.warn('[Amrut] 3D unavailable, showing static product images instead.', err);
      root.classList.remove('has-3d');
      root.classList.add('no-3d');
    };
    const start = () => {
      import('../three/experience')
        .then(({ mountExperience }) =>
          mountExperience({
            host,
            pouchFront: images.pouchTexture,
            pouchBack: images.pouchBack,
            tier: deviceTier(),
            hover: canHover(),
            onLost: () => {
              if (cancelled) return;
              api?.dispose();
              api = null;
              experienceApi.current = null;
              fail(new Error('WebGL context lost'));
            },
          }),
        )
        .then((a) => {
          if (cancelled) return a.dispose();
          api = a;
          experienceApi.current = a;
          root.classList.add('has-3d');
          if (import.meta.env.DEV) (window as unknown as { __amrut: ExperienceApi }).__amrut = a;
        })
        .catch(fail);
    };
    const idle = (window as Window & { requestIdleCallback?: (cb: () => void, o?: object) => number }).requestIdleCallback;
    const kick = () => (idle ? idle(start, { timeout: 1800 }) : window.setTimeout(start, 500));
    if (document.readyState === 'complete') kick();
    else window.addEventListener('load', kick, { once: true });
    return () => {
      cancelled = true;
      window.removeEventListener('load', kick);
      api?.dispose();
      experienceApi.current = null;
      root.classList.remove('has-3d');
    };
  }, []);

  return <div className="stage3d" ref={hostRef} aria-hidden="true" />;
}
