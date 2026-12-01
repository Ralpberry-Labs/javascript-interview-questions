import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deepClone, deepEqual, flatten, get, groupBy, chunk } from '../src/objects.mjs';

test('deepClone copies nested data, special objects and cycles', () => {
  const shared = { n: 1 };
  const src = {
    date: new Date(0),
    re: /a+/gi,
    map: new Map([['k', { v: 1 }]]),
    set: new Set([1, 2]),
    list: [shared, shared],
    [Symbol.for('s')]: 'symbol key',
  };
  src.self = src;

  const copy = deepClone(src);
  assert.notEqual(copy, src);
  assert.equal(copy.self, copy, 'cycle points at the copy');
  assert.equal(copy.list[0], copy.list[1], 'shared reference stays shared');
  assert.notEqual(copy.list[0], shared);
  assert.equal(copy.date.getTime(), 0);
  assert.notEqual(copy.date, src.date);
  assert.equal(copy.re.flags, 'gi');
  assert.deepEqual(copy.map.get('k'), { v: 1 });
  assert.notEqual(copy.map.get('k'), src.map.get('k'));
  assert.ok(copy.set.has(2));
  assert.equal(copy[Symbol.for('s')], 'symbol key');
});

test('deepEqual compares structure, not identity', () => {
  assert.ok(deepEqual({ a: [1, { b: 2 }] }, { a: [1, { b: 2 }] }));
  assert.ok(deepEqual(NaN, NaN));
  assert.ok(deepEqual(new Map([[1, { x: 1 }]]), new Map([[1, { x: 1 }]])));
  assert.ok(!deepEqual({ a: 1 }, { a: 1, b: undefined }));
  assert.ok(!deepEqual([1, 2], { 0: 1, 1: 2, length: 2 }));
  assert.ok(!deepEqual(new Date(1), new Date(2)));
});

test('flatten respects depth like Array.prototype.flat', () => {
  const nested = [1, [2, [3, [4]]], 5];
  assert.deepEqual(flatten(nested), nested.flat());
  assert.deepEqual(flatten(nested, 2), nested.flat(2));
  assert.deepEqual(flatten(nested, Infinity), [1, 2, 3, 4, 5]);
});

test('get reads nested paths with a fallback', () => {
  const obj = { a: { b: [{ c: 42 }] } };
  assert.equal(get(obj, 'a.b[0].c'), 42);
  assert.equal(get(obj, ['a', 'b', 0, 'c']), 42);
  assert.equal(get(obj, 'a.x.y', 'none'), 'none');
  assert.equal(get(null, 'a', 'none'), 'none');
});

test('groupBy matches Object.groupBy', () => {
  const items = [1, 2, 3, 4, 5];
  const parity = (n) => (n % 2 ? 'odd' : 'even');
  assert.deepEqual({ ...groupBy(items, parity) }, { ...Object.groupBy(items, parity) });
});

test('chunk splits and validates size', () => {
  assert.deepEqual(chunk([1, 2, 3, 4, 5], 2), [[1, 2], [3, 4], [5]]);
  assert.throws(() => chunk([1], 0), RangeError);
});
