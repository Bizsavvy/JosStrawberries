/**
 * Motion for the whole app (DD-031). Every GSAP import goes through this file,
 * so the cost is paid once and is easy to measure.
 *
 * Rules (docs/design/plans/account-menu-motion.md):
 * - Content is visible without the script. GSAP hides an element only once
 *   the page has rendered and it is about to animate it.
 * - Blocks come in when they scroll into view, once, with a subtle stagger:
 *   0.06 s apart, 6 items at most.
 * - Only transform and opacity move.
 * - With reduced motion, nothing moves: blocks only fade, 0.15 s (DD-030).
 */
import { useRef, type RefObject } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';

gsap.registerPlugin(ScrollTrigger, useGSAP);

export { gsap, useGSAP };

/** Matches --ease-enter and --ease-move in index.css. */
export const ease = { enter: 'power3.out', move: 'power2.inOut' } as const;

export const STAGGER = 0.06;
export const MAX_STAGGERED = 6;

const NO_PREFERENCE = '(prefers-reduced-motion: no-preference)';
const REDUCE = '(prefers-reduced-motion: reduce)';

/** Items after the sixth start with the sixth, so a long list never makes people wait. */
const cappedStagger = (index: number) => Math.min(index, MAX_STAGGERED - 1) * STAGGER;

/**
 * Elements a screen marks for motion:
 * - data-reveal="load": comes in as soon as the screen opens (the hero).
 * - data-reveal: comes in when it scrolls into view.
 * - data-reveal-children: each direct child comes in when it scrolls into view.
 */
const LOAD = '[data-reveal="load"]';
const IN_VIEW = '[data-reveal]:not([data-reveal="load"]), [data-reveal-children] > *';

/**
 * Brings marked content in, inside the element the returned ref is put on.
 * Call it once per screen, on the screen's outer element.
 */
export function useReveal<T extends HTMLElement = HTMLDivElement>(): RefObject<T | null> {
  const scope = useRef<T>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add({ full: NO_PREFERENCE, reduce: REDUCE }, (context) => {
        const reduce = !!context.conditions?.reduce;
        const root = scope.current;
        if (!root) return;

        const hidden = (distance: number) => (reduce ? { autoAlpha: 0 } : { autoAlpha: 0, y: distance });
        const shown = (duration: number) => ({
          autoAlpha: 1,
          y: 0,
          duration: reduce ? 0.15 : duration,
          ease: ease.enter,
          stagger: reduce ? 0 : cappedStagger,
          // Leave no inline styles behind once the motion is done.
          clearProps: 'opacity,visibility,transform',
        });

        const onLoad = gsap.utils.toArray<HTMLElement>(LOAD, root);
        if (onLoad.length) gsap.fromTo(onLoad, hidden(12), shown(0.6));

        const inView = gsap.utils.toArray<HTMLElement>(IN_VIEW, root);
        if (!inView.length) return;
        gsap.set(inView, hidden(16));
        ScrollTrigger.batch(inView, {
          start: 'top 85%',
          once: true,
          batchMax: MAX_STAGGERED,
          onEnter: (batch) => gsap.to(batch, shown(0.6)),
        });
      });
    },
    { scope },
  );

  return scope;
}
