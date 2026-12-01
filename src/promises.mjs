// Promise exercises: re-implement the combinators, plus sleep, timeout, retry and a concurrency limiter.

export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Same contract as Promise.all: resolves to results in input order, rejects on the first rejection. */
export function promiseAll(iterable) {
  return new Promise((resolve, reject) => {
    const items = Array.from(iterable);
    const results = new Array(items.length);
    let remaining = items.length;
    if (remaining === 0) return resolve(results);
    items.forEach((item, i) => {
      // Promise.resolve lets plain values and thenables through.
      Promise.resolve(item).then((value) => {
        results[i] = value;
        if (--remaining === 0) resolve(results);
      }, reject);
    });
  });
}

/** Same contract as Promise.allSettled. */
export function promiseAllSettled(iterable) {
  return promiseAll(
    Array.from(iterable, (item) =>
      Promise.resolve(item).then(
        (value) => ({ status: 'fulfilled', value }),
        (reason) => ({ status: 'rejected', reason }),
      ),
    ),
  );
}

/** Same contract as Promise.race: settles like the first input to settle. */
export function promiseRace(iterable) {
  return new Promise((resolve, reject) => {
    for (const item of iterable) Promise.resolve(item).then(resolve, reject);
  });
}

/** Same contract as Promise.any: first fulfillment wins; AggregateError if all reject. */
export function promiseAny(iterable) {
  return new Promise((resolve, reject) => {
    const items = Array.from(iterable);
    const errors = new Array(items.length);
    let remaining = items.length;
    if (remaining === 0) return reject(new AggregateError([], 'All promises were rejected'));
    items.forEach((item, i) => {
      Promise.resolve(item).then(resolve, (err) => {
        errors[i] = err;
        if (--remaining === 0) reject(new AggregateError(errors, 'All promises were rejected'));
      });
    });
  });
}

/** Reject with a TimeoutError if `promise` takes longer than `ms`. Clears the timer either way. */
export function withTimeout(promise, ms) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => {
      const err = new Error(`Timed out after ${ms} ms`);
      err.name = 'TimeoutError';
      reject(err);
    }, ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

/**
 * Retry an async function with exponential backoff.
 * `fn` receives the attempt number (1-based). Throws the last error after `retries` extra tries.
 */
export async function retry(fn, { retries = 3, baseMs = 100, factor = 2 } = {}) {
  let lastError;
  for (let attempt = 1; attempt <= retries + 1; attempt++) {
    try {
      return await fn(attempt);
    } catch (err) {
      lastError = err;
      if (attempt <= retries) await sleep(baseMs * factor ** (attempt - 1));
    }
  }
  throw lastError;
}

/**
 * Run async tasks with at most `limit` in flight. Results keep input order.
 * Rejects on the first failure (like Promise.all); tasks already running keep going.
 */
export async function mapWithConcurrency(items, limit, mapper) {
  const results = new Array(items.length);
  let next = 0;
  async function worker() {
    while (next < items.length) {
      const i = next++; // safe: JS is single-threaded between awaits
      results[i] = await mapper(items[i], i);
    }
  }
  const workers = Array.from({ length: Math.min(limit, items.length) }, worker);
  await Promise.all(workers);
  return results;
}
