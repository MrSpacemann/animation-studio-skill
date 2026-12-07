#!/usr/bin/env node
// new-film.mjs: makes a film folder with the plan files every film needs, outside any git checkout.
//
//   node scripts/new-film.mjs <name> --recipe launch|social [--format 16:9,1:1] [--kit <kit>] [--dir ~/animation-films]
//
// The recipe (recipes/launch.md or recipes/social.md) picks the beat sheet and the default format: launch → 16:9,
// social → 9:16. --format takes one or more (comma-separated); the blank page draws each of them (defineFilm
// { formats }), so `render.mjs --format 1x1` and `check.mjs --format 1x1` work from the first day. With --kit, the
// index.html is the kit's demo film (a working start in that look) instead of the blank page.
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { formatKey } from '../lib/film.js';
import { assertOutsideGit } from './lib/guards.mjs';

const SKILL = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SIZES = { '9x16': [1080, 1920], '16x9': [1920, 1080], '1x1': [1080, 1080], '4x5': [1080, 1350] };
const RECIPES = { launch: '16x9', social: '9x16' };
const KITS = readdirSync(join(SKILL, 'styles')).filter((k) => existsSync(join(SKILL, 'styles', k, 'demo', 'index.html')));

const { values, positionals } = parseArgs({ args: process.argv.slice(2), allowPositionals: true,
  options: { recipe: { type: 'string' }, format: { type: 'string' }, kit: { type: 'string' }, dir: { type: 'string', default: join(homedir(), 'animation-films') } } });
const fail = (m) => { console.error(m); process.exit(2); };
const usage = `Usage: node scripts/new-film.mjs <name: lower-case-with-dashes> --recipe launch|social [--format 16:9,1:1] [--kit ${KITS.join('|')}]`;
if (positionals.length !== 1 || !/^[a-z0-9][a-z0-9-]*$/.test(positionals[0])) fail(usage);
if (!RECIPES[values.recipe]) fail(`Pick the kind of film with --recipe launch|social (recipes/launch.md, recipes/social.md).\n${usage}`);
const formats = (values.format ?? RECIPES[values.recipe]).split(',').map(formatKey);
for (const f of formats) if (!SIZES[f]) fail(`--format must be among ${Object.keys(SIZES).join(', ')} (got ${f})`);
if (values.kit && !KITS.includes(values.kit)) fail(`--kit must be one of ${KITS.join(', ')}`);
const film = resolve(values.dir.replace(/^~/, homedir()), positionals[0]);
if (existsSync(film) && readdirSync(film).length) fail(`${film} already exists and is not empty`);
assertOutsideGit(join(film, 'index.html'));
mkdirSync(film, { recursive: true });

const T = (f) => join(SKILL, 'templates', 'film', f);
for (const f of ['generic.md', 'look.md', 'NOTES.md']) cpSync(T(f), join(film, f));
cpSync(T(`beats-${values.recipe}.md`), join(film, 'beats.md'));
writeFileSync(join(film, 'brief.md'), readFileSync(T('brief.md'), 'utf8')
  .replace(/- \*\*Recipe:\*\* <launch \| social>/, `- **Recipe:** ${values.recipe}`)
  .replace(/<9:16 \| 16:9 \| 1:1, more than one if needed>/, formats.map((f) => f.replace('x', ':')).join(' + ')));
if (values.kit) {
  cpSync(join(SKILL, 'styles', values.kit, 'demo'), film, { recursive: true });
  writeFileSync(join(film, 'look.md'), readFileSync(join(film, 'look.md'), 'utf8').replace('<ps1 | pixel | editorial | toon | manual | none (new look)>', values.kit));
} else {
  const fmts = `{ ${formats.map((f) => `'${f}': { width: ${SIZES[f][0]}, height: ${SIZES[f][1]} }`).join(', ')} }`;
  writeFileSync(join(film, 'index.html'), readFileSync(T('index.html'), 'utf8')
    .replaceAll('__NAME__', positionals[0]).replaceAll('__RECIPE__', `${values.recipe} film`).replaceAll('__FORMATS__', fmts));
}
console.log(`${film}  (${values.recipe}: recipes/${values.recipe}.md)\n` +
  '  plan: brief.md (with the idea) → generic.md → beats.md → storyboard.mjs (show the owner) → look.md\n' +
  `  film: index.html${values.kit ? ` (the ${values.kit} kit's demo; set its formats to ${formats.join(', ')})` : ` (${formats.join(', ')})`}`);
