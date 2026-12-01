// Classic higher-order function exercises: debounce, throttle, once, memoize, curry, compose, pipe.

/**
 * Delay calling `fn` until `wait` ms have passed without another call.
 * Trailing edge by default; pass { leading: true } to also fire on the first call.
 */
export function debounce(fn, wait, { leading = false } = {}) {
  let timer = null;
  let pendingArgs = null;
  let pendingThis = null;

  function debounced(...args) {
    const callNow = leading && timer === null;
    pendingArgs = args;
    pendingThis = this;
    clearTimeout(timer);
    timer = setTimeout(() => {
      timer = null;
      // Only fire on the trailing edge if there was a call after the leading one.
      if (pendingArgs) fn.apply(pendingThis, pendingArgs);
      pendingArgs = pendingThis = null;
    }, wait);
    if (callNow) {
      fn.apply(this, args);
      pendingArgs = pendingThis = null;
    }
  }

  debounced.cancel = () => {
    clearTimeout(timer);
    timer = pendingArgs = pendingThis = null;
  };
  return debounced;
}

/**
 * Call `fn` at most once per `wait` ms. Fires immediately, then once more at the
 * end of the window with the latest arguments if calls happened in between.
 */
export function throttle(fn, wait) {
  let last = -Infinity;
  let timer = null;
  let lastArgs = null;
  let lastThis = null;

  return function throttled(...args) {
    const now = Date.now();
    const remaining = wait - (now - last);
    if (remaining <= 0) {
      clearTimeout(timer);
      timer = null;
      last = now;
      fn.apply(this, args);
    } else {
      lastArgs = args;
      lastThis = this;
      if (timer === null) {
        timer = setTimeout(() => {
          last = Date.now();
          timer = null;
          fn.apply(lastThis, lastArgs);
          lastArgs = lastThis = null;
        }, remaining);
      }
    }
  };
}

/** Run `fn` the first time only; later calls return the first result. */
export function once(fn) {
  let called = false;
  let result;
  return function (...args) {
    if (!called) {
      called = true;
      result = fn.apply(this, args);
    }
    return result;
  };
}

/**
 * Cache results by key. The default key is the first argument, which is fast and
 * safe for one primitive argument; pass a resolver for anything else.
 */
export function memoize(fn, resolver = (first) => first) {
  const cache = new Map();
  function memoized(...args) {
    const key = resolver(...args);
    if (cache.has(key)) return cache.get(key);
    const value = fn.apply(this, args);
    cache.set(key, value);
    return value;
  }
  memoized.cache = cache;
  return memoized;
}

/** curry(f)(a)(b)(c) === curry(f)(a, b)(c) === f(a, b, c), based on f.length. */
export function curry(fn) {
  return function curried(...args) {
    if (args.length >= fn.length) return fn.apply(this, args);
    return (...more) => curried.apply(this, [...args, ...more]);
  };
}

/** compose(f, g, h)(x) === f(g(h(x))) */
export const compose = (...fns) => (x) => fns.reduceRight((acc, f) => f(acc), x);

/** pipe(f, g, h)(x) === h(g(f(x))) */
export const pipe = (...fns) => (x) => fns.reduce((acc, f) => f(acc), x);
