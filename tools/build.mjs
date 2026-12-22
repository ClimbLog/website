#!/usr/bin/env node
/* ==========================================================================
   Stamps the shared partials (partials/*.html) into every page.

   Pages mark where a partial goes:
     <!-- @partial nav -->
     <!-- /@partial nav -->
   Everything between the two markers is regenerated, so edit the partial,
   never the stamped copy. The output is committed: GitHub Pages still serves
   plain HTML with no build step at deploy time.

   Run:    node tools/build.mjs          (rewrite pages)
           node tools/build.mjs --check  (exit 1 if any page is out of date)

   The nav link that matches the page gets aria-current="page".
   ========================================================================== */

import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const check = process.argv.includes('--check');

const partials = Object.fromEntries(
  readdirSync(join(ROOT, 'partials'))
    .filter((f) => f.endsWith('.html'))
    .map((f) => [f.replace(/\.html$/, ''), readFileSync(join(ROOT, 'partials', f), 'utf8').trimEnd()]),
);

const marker = /<!-- @partial ([a-z-]+) -->[\s\S]*?<!-- \/@partial \1 -->/g;
let stale = 0;

for (const file of readdirSync(ROOT).filter((f) => f.endsWith('.html')).sort()) {
  const path = join(ROOT, file);
  const before = readFileSync(path, 'utf8');
  const pagePath = file === 'index.html' ? '/' : `/${file}`;
  const after = before.replace(marker, (_m, name) => {
    const body = partials[name];
    if (body === undefined) throw new Error(`${file}: unknown partial "${name}"`);
    const marked = body.replace(
      new RegExp(`(<a href="${pagePath.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}")(?![^>]*aria-current)`, 'g'),
      '$1 aria-current="page"',
    );
    return `<!-- @partial ${name} -->\n${marked}\n<!-- /@partial ${name} -->`;
  });
  if (after !== before) {
    stale++;
    if (check) console.error(`out of date: ${file}`);
    else { writeFileSync(path, after); console.log(`stamped ${file}`); }
  }
}

if (check && stale) {
  console.error('Run: node tools/build.mjs');
  process.exit(1);
}
if (check) console.log('partials up to date');
