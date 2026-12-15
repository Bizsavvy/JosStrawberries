import type { ComponentProps } from 'react';
import { LIST, useEnterOnChange, useReveal, useSuccessMotion } from '@/lib/motion';

/**
 * A list whose rows rise in when it scrolls into view (plan item 5). Render it
 * once the data is there, so the rows animate in place of the skeleton.
 * Rows stay tappable the whole time.
 */
export function RevealList(props: ComponentProps<'ul'>) {
  const ref = useReveal<HTMLUListElement>(LIST);
  return <ul ref={ref} data-reveal-children {...props} />;
}

/**
 * A success moment (plan item 4). Mark the icon circle data-success-icon and
 * the title and text data-success-text.
 */
export function SuccessMoment(props: ComponentProps<'div'>) {
  const ref = useSuccessMotion();
  return <div ref={ref} {...props} />;
}

/** Comes in when changeKey changes, never on the first render. */
export function EnterOnChange({ changeKey, ...props }: ComponentProps<'div'> & { changeKey: unknown }) {
  const ref = useEnterOnChange(changeKey);
  return <div ref={ref} {...props} />;
}
