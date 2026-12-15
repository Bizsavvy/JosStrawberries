#!/usr/bin/env node
// Converts shadcn/ui class names to this app's design scale.
//
// The app sets Tailwind's spacing base to 1px (see src/index.css), so `p-17`
// means 17px and matches the design numbers. shadcn writes classes for the
// default 4px base (`p-4` = 16px). Run this script on every file that
// `npx shadcn add` creates, then restyle the result to the golden scale.
//
//   node scripts/shadcn-px.mjs src/components/ui/new-thing.tsx [more files]
//
// What it changes:
//   - Spacing and size utilities: the number is multiplied by 4 (h-8 -> h-32).
//   - Radius: rounded-sm/md/lg/xl/2xl/3xl/4xl -> rounded-6/10/10/17/17/27/27.
//   - Text size: text-xs -> text-13, text-sm/base -> text-16, text-lg/xl -> text-20,
//     text-2xl -> text-26.
//   - Imports of `cn` from the "cn" package -> "@/lib/utils", which knows the
//     custom scale (otherwise `text-20` gets merged away as a color).
// It does not pick golden values for you. After it runs, round each value to
// the nearest scale step (4 6 10 17 27 44 72 116) by hand.

import { readFileSync, writeFileSync } from 'node:fs';

const spacingPrefixes = [
  'p', 'px', 'py', 'pt', 'pr', 'pb', 'pl', 'ps', 'pe',
  'm', 'mx', 'my', 'mt', 'mr', 'mb', 'ml', 'ms', 'me',
  'gap', 'gap-x', 'gap-y', 'space-x', 'space-y',
  'w', 'h', 'size', 'min-w', 'min-h', 'max-w', 'max-h',
  'inset', 'inset-x', 'inset-y', 'top', 'right', 'bottom', 'left', 'start', 'end',
  'translate-x', 'translate-y', 'scroll-m', 'scroll-p', 'indent', 'leading', 'basis',
  'slide-in-from-top', 'slide-in-from-bottom', 'slide-in-from-left', 'slide-in-from-right',
  'slide-in-from-start', 'slide-in-from-end',
  'slide-out-to-top', 'slide-out-to-bottom', 'slide-out-to-left', 'slide-out-to-right',
  'slide-out-to-start', 'slide-out-to-end',
];

// Longest prefixes first, so `gap-x-2` is not read as `gap` + `x-2`.
const prefixAlt = [...spacingPrefixes]
  .sort((a, b) => b.length - a.length)
  .map((p) => p.replace(/-/g, '\\-'))
  .join('|');

// A class token starts at the start of the string, after a space, a quote,
// a backtick or a variant colon. It may start with `-` (negative value).
const spacingRe = new RegExp(
  `(^|[\\s"'\`:])(-?)(${prefixAlt})-(\\d+(?:\\.\\d+)?)(?![\\d./\\w-])`,
  'g',
);

const radiusMap = {
  'rounded-xs': 'rounded-4',
  'rounded-sm': 'rounded-6',
  'rounded-md': 'rounded-10',
  'rounded-lg': 'rounded-10',
  'rounded-xl': 'rounded-17',
  'rounded-2xl': 'rounded-17',
  'rounded-3xl': 'rounded-27',
  'rounded-4xl': 'rounded-27',
};

const textMap = {
  'text-xs': 'text-13',
  'text-sm': 'text-16',
  'text-base': 'text-16',
  'text-lg': 'text-20',
  'text-xl': 'text-20',
  'text-2xl': 'text-26',
  'text-[0.8rem]': 'text-13',
};

function convert(source) {
  let out = source.replace(spacingRe, (_m, lead, neg, prefix, num) => {
    const value = Math.round(Number(num) * 4 * 100) / 100;
    return `${lead}${neg}${prefix}-${value}`;
  });

  // shadcn caps some radii with min(); our scale already caps them.
  out = out.replace(/rounded-\[min\(var\(--radius-\w+\),\s*\d+px\)\]/g, 'rounded-10');

  out = out.replace(/from\s+(['"])cn\1/g, 'from "@/lib/utils"');

  for (const [from, to] of Object.entries({ ...radiusMap, ...textMap })) {
    const escaped = from.replace(/[[\]().]/g, '\\$&');
    // Match side and corner forms too: rounded-t-xl, rounded-tl-lg.
    const re = from.startsWith('rounded-')
      ? new RegExp(`\\brounded(-[trblse]{1,2})?-${escaped.slice('rounded-'.length)}(?![\\w-])`, 'g')
      : new RegExp(`(^|[\\s"'\`:])${escaped}(?![\\w-])`, 'g');
    out = from.startsWith('rounded-')
      ? out.replace(re, (_m, side = '') => `rounded${side}-${to.slice('rounded-'.length)}`)
      : out.replace(re, (_m, lead) => `${lead}${to}`);
  }
  return out;
}

const files = process.argv.slice(2);
if (files.length === 0) {
  console.error('Usage: node scripts/shadcn-px.mjs <file> [more files]');
  process.exit(1);
}
for (const file of files) {
  const before = readFileSync(file, 'utf8');
  const after = convert(before);
  if (after !== before) {
    writeFileSync(file, after);
    console.log(`converted ${file}`);
  } else {
    console.log(`unchanged ${file}`);
  }
}
