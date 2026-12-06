// Checks that every language in i18n/ has every text of the lecture, with the
// same {placeholders} and the same HTML tags as English.
//
//   node dev/check-i18n.mjs            check all languages
//   node dev/check-i18n.mjs --english  print all English texts as JSON
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

// load the i18n files the way the browser does
const sandbox = { window: {} };
sandbox.window.window = sandbox.window;
vm.createContext(sandbox.window);
const files = readdirSync(join(root, 'i18n')).filter(f => f.endsWith('.js')).sort();
for (const f of files) vm.runInContext(readFileSync(join(root, 'i18n', f), 'utf8'), sandbox.window, { filename: f });
const I18N = sandbox.window.I18N;

// the English texts: those written in index.html plus i18n/en.js
const html = readFileSync(join(root, 'index.html'), 'utf8');
const english = {};
for (const m of html.matchAll(/<(\w+)[^>]*?\sdata-i18n="([^"]+)"[^>]*>([\s\S]*?)<\/\1>/g)) english[m[2]] ??= m[3].trim();
for (const m of html.matchAll(/<\w+[^>]*?\sdata-i18n-aria="([^"]+)"[^>]*?\saria-label="([^"]*)"/g)) english[m[1]] ??= m[2];
Object.assign(english, I18N.en.t);

if (process.argv.includes('--english')) {
  console.log(JSON.stringify(english, null, 2));
  process.exit(0);
}

const placeholders = s => [...s.matchAll(/\{(\w+)\}/g)].map(m => m[1]).sort().join(',');
const tags = s => [...s.matchAll(/<\/?(\w+)/g)].map(m => m[0]).sort().join(',');

let problems = 0;
const report = (code, msg) => { problems++; console.log(`${code}: ${msg}`); };
for (const code of Object.keys(I18N).filter(c => c !== 'en')) {
  const L = I18N[code];
  for (const field of ['name', 'lang', 'locale']) if (!L[field]) report(code, `missing ${field}`);
  for (const [key, en] of Object.entries(english)) {
    const s = L.t[key];
    if (typeof s !== 'string' || !s.trim()) { report(code, `missing "${key}"`); continue; }
    if (placeholders(s) !== placeholders(en)) report(code, `"${key}" has placeholders {${placeholders(s)}}, English has {${placeholders(en)}}`);
    if (tags(s) !== tags(en)) report(code, `"${key}" has tags [${tags(s)}], English has [${tags(en)}]`);
  }
  for (const key of Object.keys(L.t)) if (!(key in english)) report(code, `unknown key "${key}"`);
}
console.log(problems
  ? `\n${problems} problem(s).`
  : `All ${Object.keys(I18N).length} languages have all ${Object.keys(english).length} texts.`);
process.exit(problems ? 1 : 0);
