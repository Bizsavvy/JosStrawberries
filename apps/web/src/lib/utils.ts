import { createCn } from 'cn/config';

/**
 * Class-name merger that knows this app's custom scale.
 * Without this, `text-20` looks like a text color, so `cn('text-20', 'text-foreground')`
 * would drop the size. Keep these lists in step with the @theme block in index.css.
 */
export const cn = createCn({
  extend: {
    classGroups: {
      'font-size': [{ text: ['13', '16', '20', '26', '33', '42', '53'] }],
      rounded: [{ rounded: ['4', '6', '10', '17', '27'] }],
      shadow: [{ shadow: ['float'] }],
    },
  },
});
