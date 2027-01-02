import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { matchingPattern } from '../../site/src/lib/match.ts';
import { all, first, parseMetadata } from '../../tools/metadata.ts';
import { readUserscripts } from '../../tools/scripts.ts';

const RAW =
  'https://raw.githubusercontent.com/vash-fiery/userscripts/main/scripts';

test('the metadata block is read in order, and only the block', () => {
  const meta = parseMetadata(`// ==UserScript==
// @name        A  script
// @match       https://a.example/*
// @match       https://b.example/*
// @noframes
// ==/UserScript==
// @name        Not this one`);
  assert.equal(first(meta, 'name'), 'A  script');
  assert.equal(all(meta, 'match').length, 2);
  assert.deepEqual(all(meta, 'noframes'), ['']);
  assert.deepEqual(parseMetadata('// @name No block'), []);
});

for (const script of readUserscripts({ history: false })) {
  test(`${script.slug} has a complete metadata block`, () => {
    const file = `${script.slug}.user.js`;
    const meta = parseMetadata(
      readFileSync(new URL(`../../scripts/${file}`, import.meta.url), 'utf8'),
    );
    for (const key of ['namespace', 'description', 'license']) {
      assert.ok(first(meta, key), `@${key} is missing`);
    }
    assert.ok(all(meta, 'grant').length, '@grant is missing');
    assert.equal(first(meta, 'downloadURL'), `${RAW}/${file}`);
    assert.equal(first(meta, 'updateURL'), `${RAW}/${file}`);
    assert.ok(script.matches.length, '@match is missing');
    // Throws for a pattern that isn't valid.
    assert.doesNotThrow(() => matchingPattern(script, 'https://example.com/'));
    for (const url of script.requires) {
      assert.match(url, /^https:\/\/.+\d+\.\d+\.\d+/, `${url} isn't pinned`);
    }
  });
}
