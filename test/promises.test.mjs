import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  sleep, promiseAll, promiseAllSettled, promiseRace, promiseAny, withTimeout, retry, mapWithConcurrency,
} from '../src/promises.mjs';

test('promiseAll keeps input order and accepts plain values', async () => {
  const result = await promiseAll([sleep(20).then(() => 'slow'), 'plain', Promise.resolve('fast')]);
  assert.deepEqual(result, ['slow', 'plain', 'fast']);
  assert.deepEqual(await promiseAll([]), []);
});

test('promiseAll rejects with the first rejection', async () => {
  await assert.rejects(promiseAll([sleep(30), Promise.reject(new Error('boom'))]), /boom/);
});

test('promiseAllSettled reports every outcome', async () => {
  const result = await promiseAllSettled([1, Promise.reject('no')]);
  assert.deepEqual(result, [
    { status: 'fulfilled', value: 1 },
    { status: 'rejected', reason: 'no' },
  ]);
});

test('promiseRace settles with the fastest', async () => {
  const winner = await promiseRace([sleep(30).then(() => 'slow'), sleep(5).then(() => 'fast')]);
  assert.equal(winner, 'fast');
});

test('promiseAny ignores rejections until all reject', async () => {
  assert.equal(await promiseAny([Promise.reject(1), sleep(5).then(() => 'ok')]), 'ok');
  await assert.rejects(promiseAny([Promise.reject(1), Promise.reject(2)]), (err) => {
    assert.ok(err instanceof AggregateError);
    assert.deepEqual(err.errors, [1, 2]);
    return true;
  });
});

test('withTimeout rejects slow work and passes fast work through', async () => {
  assert.equal(await withTimeout(sleep(5).then(() => 'done'), 100), 'done');
  await assert.rejects(withTimeout(sleep(100), 10), { name: 'TimeoutError' });
});

test('retry succeeds after transient failures', async () => {
  let calls = 0;
  const value = await retry(
    async () => {
      calls++;
      if (calls < 3) throw new Error('flaky');
      return 'ok';
    },
    { retries: 3, baseMs: 1 },
  );
  assert.equal(value, 'ok');
  assert.equal(calls, 3);
});

test('retry gives up and throws the last error', async () => {
  let calls = 0;
  await assert.rejects(
    retry(async (attempt) => {
      calls++;
      throw new Error(`fail ${attempt}`);
    }, { retries: 2, baseMs: 1 }),
    /fail 3/,
  );
  assert.equal(calls, 3);
});

test('mapWithConcurrency never exceeds the limit and keeps order', async () => {
  let running = 0;
  let peak = 0;
  const out = await mapWithConcurrency([30, 10, 20, 5, 15], 2, async (ms, i) => {
    running++;
    peak = Math.max(peak, running);
    await sleep(ms);
    running--;
    return i;
  });
  assert.deepEqual(out, [0, 1, 2, 3, 4]);
  assert.equal(peak, 2);
});
