import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import { debounce, throttle, once, memoize, curry, compose, pipe } from '../src/functions.mjs';

test('debounce fires once with the last arguments after the quiet period', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const fn = mock.fn();
  const d = debounce(fn, 100);
  d(1);
  d(2);
  t.mock.timers.tick(99);
  d(3);
  t.mock.timers.tick(99);
  assert.equal(fn.mock.callCount(), 0);
  t.mock.timers.tick(1);
  assert.equal(fn.mock.callCount(), 1);
  assert.deepEqual(fn.mock.calls[0].arguments, [3]);
});

test('debounce leading fires immediately and not again for a single call', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const fn = mock.fn();
  const d = debounce(fn, 100, { leading: true });
  d('a');
  assert.equal(fn.mock.callCount(), 1);
  t.mock.timers.tick(100);
  assert.equal(fn.mock.callCount(), 1);
  d('b');
  d('c');
  t.mock.timers.tick(100);
  assert.deepEqual(fn.mock.calls.map((c) => c.arguments[0]), ['a', 'b', 'c']);
});

test('debounce.cancel drops the pending call', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const fn = mock.fn();
  const d = debounce(fn, 50);
  d();
  d.cancel();
  t.mock.timers.tick(100);
  assert.equal(fn.mock.callCount(), 0);
});

test('throttle runs at most once per window and keeps the trailing call', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] });
  const fn = mock.fn();
  const th = throttle(fn, 100);
  th(1); // immediate
  th(2);
  th(3); // trailing candidate
  assert.equal(fn.mock.callCount(), 1);
  t.mock.timers.tick(100);
  assert.equal(fn.mock.callCount(), 2);
  assert.deepEqual(fn.mock.calls.map((c) => c.arguments[0]), [1, 3]);
});

test('once caches the first result', () => {
  let n = 0;
  const init = once(() => ++n);
  assert.equal(init(), 1);
  assert.equal(init(), 1);
  assert.equal(n, 1);
});

test('memoize avoids recomputation and supports a resolver', () => {
  const slow = mock.fn((a, b) => a + b);
  const fast = memoize(slow, (a, b) => `${a},${b}`);
  assert.equal(fast(1, 2), 3);
  assert.equal(fast(1, 2), 3);
  assert.equal(fast(2, 1), 3);
  assert.equal(slow.mock.callCount(), 2);
});

test('curry accepts arguments in any grouping', () => {
  const add3 = curry((a, b, c) => a + b + c);
  assert.equal(add3(1)(2)(3), 6);
  assert.equal(add3(1, 2)(3), 6);
  assert.equal(add3(1)(2, 3), 6);
  assert.equal(add3(1, 2, 3), 6);
});

test('compose runs right to left, pipe left to right', () => {
  const inc = (x) => x + 1;
  const dbl = (x) => x * 2;
  assert.equal(compose(inc, dbl)(5), 11);
  assert.equal(pipe(inc, dbl)(5), 12);
});
