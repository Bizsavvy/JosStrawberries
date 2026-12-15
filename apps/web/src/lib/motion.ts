/**
 * Motion for the whole app (DD-031). Every GSAP import goes through this file,
 * so the cost is paid once and is easy to measure.
 *
 * Rules (docs/design/plans/account-menu-motion.md):
 * - Content is visible without the script. GSAP hides an element only once
 *   the page has rendered and it is about to animate it.
 * - Blocks come in when they scroll into view, once, with a subtle stagger:
 *   0.06 s apart, 6 items at most.
 * - Only transform and opacity move. The one exception is the tab bar capsule,
 *   which changes width as it moves between tabs of different widths.
 * - With reduced motion, nothing moves: blocks only fade, 0.15 s (DD-030).
 */
import { useRef, type RefObject } from 'react';
import { gsap } from 'gsap';
import { Flip } from 'gsap/Flip';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';

gsap.registerPlugin(ScrollTrigger, Flip, useGSAP);

export { gsap, useGSAP };

/** Matches --ease-enter and --ease-move in index.css. */
export const ease = { enter: 'power3.out', move: 'power2.inOut' } as const;

export const STAGGER = 0.06;
export const MAX_STAGGERED = 6;
/** How long a fade takes when the person has asked for reduced motion. */
const REDUCED_FADE = 0.15;

const NO_PREFERENCE = '(prefers-reduced-motion: no-preference)';
const REDUCE = '(prefers-reduced-motion: reduce)';

export const prefersReducedMotion = () => window.matchMedia(REDUCE).matches;

/** Items after the sixth start with the sixth, so a long list never makes people wait. */
const cappedStagger = (index: number) => Math.min(index, MAX_STAGGERED - 1) * STAGGER;

/** Leave no inline styles behind once the motion is done. */
const CLEAR = 'opacity,visibility,transform';

/** Runs `build` once for each motion setting, and again if the setting changes. */
function byMotionSetting(build: (reduce: boolean) => void) {
  const mm = gsap.matchMedia();
  mm.add({ full: NO_PREFERENCE, reduce: REDUCE }, (context) => build(!!context.conditions?.reduce));
}

// ---------------------------------------------------------------- Reveals

/**
 * Elements a screen marks for motion:
 * - data-reveal="load": comes in as soon as the screen opens (the hero).
 * - data-reveal: comes in when it scrolls into view.
 * - data-reveal-children: each direct child comes in when it scrolls into view.
 */
const LOAD = '[data-reveal="load"]';
const IN_VIEW = '[data-reveal]:not([data-reveal="load"]), [data-reveal-children] > *';

export interface RevealOptions {
  /** How far, in px, a block rises as it comes in. */
  distance?: number;
  /** Seconds each block takes. */
  duration?: number;
  /** When a block starts, as a ScrollTrigger start. */
  start?: string;
}

/** The landing page: larger and slower, people see it once or twice. */
const PAGE: Required<RevealOptions> = { distance: 16, duration: 0.6, start: 'top 85%' };
/** Lists in the app: short, so everyday screens never feel slow. */
export const LIST: Required<RevealOptions> = { distance: 8, duration: 0.3, start: 'top 95%' };

/**
 * Brings marked content in, inside the element the returned ref is put on.
 * Call it once per screen, on the screen's outer element. It runs when that
 * element mounts, so put it on an element that mounts with its content.
 */
export function useReveal<T extends HTMLElement = HTMLDivElement>(options: RevealOptions = {}): RefObject<T | null> {
  const scope = useRef<T>(null);
  const { distance, duration, start } = { ...PAGE, ...options };

  useGSAP(
    () =>
      byMotionSetting((reduce) => {
        const root = scope.current;
        if (!root) return;

        const hidden = (d: number) => (reduce ? { autoAlpha: 0 } : { autoAlpha: 0, y: d });
        const shown = (seconds: number) => ({
          autoAlpha: 1,
          y: 0,
          duration: reduce ? REDUCED_FADE : seconds,
          ease: ease.enter,
          stagger: reduce ? 0 : cappedStagger,
          clearProps: CLEAR,
        });

        const onLoad = gsap.utils.toArray<HTMLElement>(LOAD, root);
        if (onLoad.length) gsap.fromTo(onLoad, hidden(12), shown(0.6));

        const inView = gsap.utils.toArray<HTMLElement>(IN_VIEW, root);
        if (!inView.length) return;
        gsap.set(inView, hidden(distance));
        ScrollTrigger.batch(inView, {
          start,
          once: true,
          batchMax: MAX_STAGGERED,
          onEnter: (batch) => gsap.to(batch, shown(duration)),
        });
      }),
    { scope },
  );

  return scope;
}

// ---------------------------------------------------------------- Success moments

/**
 * A rare, good moment (payment done). The icon circle marked
 * data-success-icon grows in, then each data-success-text element rises in.
 */
export function useSuccessMotion<T extends HTMLElement = HTMLDivElement>(): RefObject<T | null> {
  const scope = useRef<T>(null);

  useGSAP(
    () =>
      byMotionSetting((reduce) => {
        const root = scope.current;
        if (!root) return;
        const icon = gsap.utils.toArray<HTMLElement>('[data-success-icon]', root);
        const text = gsap.utils.toArray<HTMLElement>('[data-success-text]', root);

        if (reduce) {
          gsap.fromTo([...icon, ...text], { autoAlpha: 0 }, { autoAlpha: 1, duration: REDUCED_FADE, clearProps: CLEAR });
          return;
        }
        gsap
          .timeline()
          .fromTo(icon, { autoAlpha: 0, scale: 0.8 }, { autoAlpha: 1, scale: 1, duration: 0.4, ease: 'back.out(1.6)', clearProps: CLEAR })
          .fromTo(
            text,
            { autoAlpha: 0, y: 8 },
            { autoAlpha: 1, y: 0, duration: 0.4, ease: ease.enter, stagger: STAGGER, clearProps: CLEAR },
            '-=0.25',
          );
      }),
    { scope },
  );

  return scope;
}

// ---------------------------------------------------------------- State changes

/**
 * Brings the element in when `key` changes, for example when an owner action
 * moves a booking on and a new note replaces the old one. It does nothing on
 * the first render, so opening a screen never animates.
 */
export function useEnterOnChange<T extends HTMLElement = HTMLDivElement>(key: unknown): RefObject<T | null> {
  const scope = useRef<T>(null);
  const first = useRef(true);

  useGSAP(
    () => {
      if (first.current) {
        first.current = false;
        return;
      }
      const el = scope.current;
      if (!el) return;
      const reduce = prefersReducedMotion();
      gsap.fromTo(
        el,
        reduce ? { autoAlpha: 0 } : { autoAlpha: 0, y: 8 },
        { autoAlpha: 1, y: 0, duration: reduce ? REDUCED_FADE : 0.3, ease: ease.enter, clearProps: CLEAR },
      );
    },
    { dependencies: [key], scope },
  );

  return scope;
}

/**
 * Trip stages: when the trip moves on, the newly filled dot (the element
 * marked data-stage={current}) scales in. Nothing moves on the first render.
 */
export function useStageMotion<T extends HTMLElement = HTMLOListElement>(current: number): RefObject<T | null> {
  const scope = useRef<T>(null);
  const previous = useRef(current);

  useGSAP(
    () => {
      const moved = current > previous.current;
      previous.current = current;
      const dot = scope.current?.querySelector(`[data-stage="${current}"]`);
      if (!moved || !dot) return;
      gsap.fromTo(
        dot,
        prefersReducedMotion() ? { autoAlpha: 0 } : { autoAlpha: 0, scale: 0.6 },
        { autoAlpha: 1, scale: 1, duration: prefersReducedMotion() ? REDUCED_FADE : 0.2, ease: ease.enter, clearProps: CLEAR },
      );
    },
    { dependencies: [current], scope },
  );

  return scope;
}

// ---------------------------------------------------------------- Tab bar

const CAPSULE = '[data-flip-id="tab-capsule"]';

/**
 * Where the active tab capsule was when a tab was tapped. It lives outside
 * React because the farmer tab bar mounts again with each page.
 */
let tapped: { state: Flip.FlipState; at: number } | null = null;

/** Call when a tab is tapped, before the route changes. */
export function rememberTabCapsule(nav: HTMLElement | null) {
  const capsule = nav?.querySelector(CAPSULE);
  tapped = capsule ? { state: Flip.getState(capsule), at: Date.now() } : null;
}

/**
 * After a tab tap, the capsule slides from the old tab to the new one
 * (0.25 s), and the page's content fades in (0.15 s). With reduced motion
 * the capsule jumps and only the fade stays.
 */
export function useTabCapsule(nav: RefObject<HTMLElement | null>, pathname: string) {
  useGSAP(
    () => {
      const from = tapped;
      // Forget the tap after this task, not now: in development React runs
      // this twice on mount, and the second run must still find it.
      setTimeout(() => {
        if (tapped === from) tapped = null;
      });
      // Ignore a tap that did not lead here, such as a tap on the open tab.
      if (!from || Date.now() - from.at > 1500) return;

      const page = gsap.utils.toArray<HTMLElement>('main > :not([data-tab-bar])');
      gsap.fromTo(page, { autoAlpha: 0 }, { autoAlpha: 1, duration: REDUCED_FADE, ease: ease.enter, clearProps: CLEAR });

      const capsule = nav.current?.querySelector(CAPSULE);
      if (!capsule || prefersReducedMotion()) return;
      Flip.from(from.state, { targets: capsule, duration: 0.25, ease: ease.move });
    },
    { dependencies: [pathname] },
  );
}
