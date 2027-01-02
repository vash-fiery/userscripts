import assert from 'node:assert/strict';
import { test } from 'node:test';
import { matchingPattern, siteLabel, sites } from '../../site/src/lib/match.ts';

const script = (...matches: string[]) => ({ matches, excludes: [] });

test('@match covers the scheme, host and path', () => {
  const s = script('https://greasyfork.org/*');
  const runs = (url: string) => !!matchingPattern(s, url);
  assert.ok(runs('https://greasyfork.org/en/scripts'));
  assert.ok(!runs('http://greasyfork.org/'));
  assert.ok(!runs('https://sub.greasyfork.org/'));
  assert.ok(!runs('https://example.com/?u=https://greasyfork.org/'));
});

test('a wildcard host covers the domain and its subdomains', () => {
  const s = script('*://*.example.com/*');
  for (const host of ['example.com', 'a.example.com', 'a.b.example.com']) {
    assert.ok(matchingPattern(s, `https://${host}/`), host);
  }
  assert.equal(matchingPattern(s, 'https://notexample.com/'), undefined);
});

test('@include takes a regular expression or a glob', () => {
  const regex = String.raw`/^https:\/\/www\.google\.(?:com?\.)?[a-z]{2,3}\//`;
  assert.equal(
    matchingPattern(script(regex), 'https://www.google.co.uk/search'),
    regex,
  );
  assert.ok(matchingPattern(script('*example*'), 'https://example.com/'));
});

test('@exclude wins over @match, and the fragment is ignored', () => {
  const s = {
    matches: ['https://example.com/*'],
    excludes: ['https://example.com/private*'],
  };
  assert.equal(matchingPattern(s, 'https://example.com/private/a'), undefined);
  assert.ok(matchingPattern(s, 'https://example.com/#/private'));
});

test('patterns have short labels', () => {
  const google = String.raw`/^https:\/\/www\.google\.(?:com?\.)?[a-z]{2,3}\//`;
  assert.equal(siteLabel('*://*/*'), 'every site');
  assert.equal(siteLabel('https://www.example.com/*'), 'example.com');
  assert.equal(siteLabel(google), 'google.*');
  assert.deepEqual(sites(script('https://www.google.com/*', google)), [
    'google.*',
  ]);
});
