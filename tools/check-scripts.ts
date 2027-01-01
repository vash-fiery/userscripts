// Checks that a change to a published userscript reaches installed copies:
// Tampermonkey only updates to a higher @version, and finds the script by its
// file name, @name, @namespace and update URLs.
//
//   node tools/check-scripts.ts <base> [head]
//
// Compares head (the working tree if left out) with where it left base.

import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { parseMetadata } from './metadata.ts';

const FIXED = ['name', 'namespace', 'downloadURL', 'updateURL'];

const git = (...args: string[]) =>
  execFileSync('git', args, { encoding: 'utf8', stdio: 'pipe' });

const [base, head] = process.argv.slice(2);

let from: string;
try {
  from = git('merge-base', base, head ?? 'HEAD').trim();
} catch {
  // A new branch, a force push or a run started by hand.
  console.log('Nothing to compare with, so script versions are not checked.');
  process.exit(0);
}

const problems: [file: string, message: string][] = [];
const range = head ? [from, head] : [from];
const changes = git(
  'diff',
  '--name-status',
  '--find-renames',
  ...range,
  '--',
  'scripts/*.user.js',
);

for (const line of changes.split('\n').filter(Boolean)) {
  const [status, file, renamedTo] = line.split('\t');
  if (status.startsWith('R')) {
    problems.push([
      renamedTo,
      `was ${file}. Installed copies update from the old file name, so keep it.`,
    ]);
    continue;
  }
  // New and deleted scripts have nothing to compare.
  if (status !== 'M') continue;

  const before = new Map(parseMetadata(git('show', `${from}:${file}`)));
  const after = new Map(
    parseMetadata(
      head ? git('show', `${head}:${file}`) : readFileSync(file, 'utf8'),
    ),
  );
  for (const key of FIXED) {
    if (before.get(key) !== after.get(key)) {
      problems.push([
        file,
        `@${key} changed. Installed copies would stop updating, so put it back.`,
      ]);
    }
  }
  const [old, current] = [before.get('version'), after.get('version')];
  if (old && (current ?? '').localeCompare(old, 'en', { numeric: true }) <= 0) {
    problems.push([
      file,
      `@version must be higher than ${old} (it is ${current ?? 'missing'}), or installed copies won't update.`,
    ]);
  }
}

for (const [file, message] of problems) {
  console.log(
    process.env.GITHUB_ACTIONS
      ? `::error file=${file}::${message}`
      : `${file}: ${message}`,
  );
}
if (problems.length) process.exit(1);
console.log('Every changed script keeps its identity and has a new @version.');
