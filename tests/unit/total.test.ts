import assert from 'node:assert/strict';
import { test } from 'node:test';
import { total } from './total.ts';

test('adds up every number', () => {
  assert.equal(total([1, 2, 3]), 6);
  assert.equal(total([]), 0);
});
