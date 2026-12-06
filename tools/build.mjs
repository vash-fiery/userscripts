#!/usr/bin/env node
// Builds every src/<name>.user.js into a single-file userscript at
// scripts/<name>.user.js.
//
// The source keeps its ==UserScript== metadata block at the top and may
// import other modules (local files or npm packages). esbuild bundles the
// code into one IIFE, the metadata block is re-emitted as the header, and
// missing repository URLs (@homepageURL, @supportURL, @downloadURL,
// @updateURL) are filled in so installed copies auto-update from main.
//
// Usage:
//   node tools/build.mjs            build all scripts
//   node tools/build.mjs --watch    rebuild on change
//   node tools/build.mjs --check    fail if scripts/ is out of date

import { readdir, readFile, writeFile, mkdir } from 'node:fs/promises';
import { existsSync, watch } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as esbuild from 'esbuild';
import * as prettier from 'prettier';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'src');
const OUT = path.join(ROOT, 'scripts');
const REPO = 'vash-fiery/userscripts';
const RAW = `https://raw.githubusercontent.com/${REPO}/main/scripts`;

const args = new Set(process.argv.slice(2));
const WATCH = args.has('--watch');
const CHECK = args.has('--check');

const META_RE = /^\s*(\/\/\s*==UserScript==[\s\S]*?\/\/\s*==\/UserScript==)/;

function parseMeta(block) {
  const entries = [];
  for (const line of block.split('\n')) {
    const m = line.match(/^\s*\/\/\s*@(\S+)(?:\s+(.*?))?\s*$/);
    if (m) entries.push([m[1], m[2] ?? '']);
  }
  return entries;
}

function renderMeta(entries) {
  const width = Math.max(...entries.map(([k]) => k.length)) + 2;
  const lines = entries.map(([k, v]) =>
    `// @${k.padEnd(width - 1)}${v}`.trimEnd(),
  );
  return ['// ==UserScript==', ...lines, '// ==/UserScript=='].join('\n');
}

function completeMeta(entries, file) {
  const has = (k) => entries.some(([key]) => key === k);
  const required = ['name', 'version', 'match'];
  for (const k of required) {
    if (!has(k) && !(k === 'match' && has('include'))) {
      throw new Error(`${file}: missing required @${k}`);
    }
  }
  const defaults = [
    ['homepageURL', `https://github.com/${REPO}`],
    ['supportURL', `https://github.com/${REPO}/issues`],
    ['downloadURL', `${RAW}/${file}`],
    ['updateURL', `${RAW}/${file}`],
  ];
  for (const [k, v] of defaults) if (!has(k)) entries.push([k, v]);
  return entries;
}

async function listSources() {
  const files = await readdir(SRC);
  return files.filter((f) => f.endsWith('.user.js')).sort();
}

async function buildOne(file) {
  const input = path.join(SRC, file);
  const source = await readFile(input, 'utf8');
  const match = source.match(META_RE);
  if (!match) throw new Error(`${file}: no ==UserScript== metadata block`);
  const header = renderMeta(completeMeta(parseMeta(match[1]), file));

  const result = await esbuild.build({
    entryPoints: [input],
    bundle: true,
    write: false,
    format: 'iife',
    target: 'es2020',
    platform: 'browser',
    charset: 'utf8',
    legalComments: 'none',
    logLevel: 'silent',
  });
  // Drop the "// src/<file>" path comments esbuild adds for each module.
  const body = result.outputFiles[0].text.replace(/^\s*\/\/ src\/.*\n/gm, '');
  const options = await prettier.resolveConfig(input);
  const code = await prettier.format(`${header}\n\n${body}`, {
    ...options,
    parser: 'babel',
  });
  return { file, code };
}

async function buildAll() {
  const files = await listSources();
  const built = await Promise.all(files.map(buildOne));
  await mkdir(OUT, { recursive: true });

  const stale = [];
  for (const { file, code } of built) {
    const out = path.join(OUT, file);
    const current = existsSync(out) ? await readFile(out, 'utf8') : null;
    if (current === code) continue;
    if (CHECK) stale.push(file);
    else {
      await writeFile(out, code);
      console.log(`built scripts/${file}`);
    }
  }
  return stale;
}

async function main() {
  if (WATCH) {
    const rebuild = () => buildAll().catch((err) => console.error(err.message));
    await rebuild();
    let timer;
    watch(SRC, { recursive: true }, () => {
      clearTimeout(timer);
      timer = setTimeout(rebuild, 100);
    });
    console.log('watching src/ for changes…');
    return;
  }

  const stale = await buildAll();
  if (CHECK && stale.length) {
    console.error(
      `Out of date: ${stale.map((f) => `scripts/${f}`).join(', ')}\nRun \`npm run build\` and commit the result.`,
    );
    process.exit(1);
  }
  if (CHECK) console.log('scripts/ is up to date.');
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
