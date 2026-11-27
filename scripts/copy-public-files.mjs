#!/usr/bin/env node
/**
 * COPY THE PUBLIC WEBSITE'S PHOTOGRAPHS AND DOCUMENTS INTO THIS SITE.
 *
 * The pages show photographs and offer documents (PDFs)
 * that still live on the club's present website, glidingclub.org.uk. That is
 * fine while that website is running. BEFORE IT IS SWITCHED OFF, run this
 * once, in the Codespace:
 *
 *     node scripts/copy-public-files.mjs
 *
 * It reads src/content/public-site.ts, fetches every file it names into public/site/ (same folders, same names), and then changes
 * `COPIED` in src/content/public-site.ts to true so the pages use the copies. Then
 * commit and push as usual. Running it twice does no harm: files already
 * copied are skipped.
 *
 * If any file cannot be fetched it says which, changes nothing in site.ts,
 * and stops with an error, so the site never points at a file it has not got.
 */
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';

const FROM = 'https://www.glidingclub.org.uk/wp-content/uploads/';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const sitePath = path.join(root, 'src/content/public-site.ts');

const site = await readFile(sitePath, 'utf8');

const files = new Set();
// file: '2024/04/name.webp'   and   g('2024/04/name.jpg', ...)
for (const m of site.matchAll(/(?:file:\s*|g\()'(\d{4}\/\d{2}\/[^']+)'/g)) files.add(m[1]);

console.log(`${files.size} files to copy into public/site/`);
const failed = [];
let copied = 0;
let had = 0;

for (const f of [...files].sort()) {
  const to = path.join(root, 'public/site', decodeURIComponent(f));
  if (!to.startsWith(path.join(root, 'public/site') + path.sep)) {
    failed.push(`${f} (odd name)`);
    continue;
  }
  try {
    if ((await stat(to)).size > 0) {
      had++;
      continue;
    }
  } catch {
    // not there yet
  }
  try {
    const res = await fetch(FROM + f);
    if (!res.ok) throw new Error(`the old website answered ${res.status}`);
    const bytes = Buffer.from(await res.arrayBuffer());
    if (bytes.length === 0) throw new Error('empty file');
    await mkdir(path.dirname(to), { recursive: true });
    await writeFile(to, bytes);
    copied++;
    console.log(`  copied ${f} (${Math.round(bytes.length / 1024)} KB)`);
  } catch (e) {
    failed.push(`${f} — ${e.message}`);
  }
}

console.log(`\n${copied} copied, ${had} already here, ${failed.length} failed.`);
if (failed.length) {
  console.error('\nThese could not be fetched. Nothing in src/content/public-site.ts was changed:\n  ' + failed.join('\n  '));
  process.exit(1);
}

if (site.includes('export const COPIED = false;')) {
  await writeFile(sitePath, site.replace('export const COPIED = false;', 'export const COPIED = true;'));
  console.log('src/content/public-site.ts now uses the copies (COPIED = true).');
} else {
  console.log('src/content/public-site.ts already uses the copies.');
}
console.log('Next: commit and push.');
