// "Implement X yourself" exercises. These are standalone functions rather than
// prototype patches, so the test suite never mutates built-ins.

/** Like Function.prototype.call */
export function myCall(fn, thisArg, ...args) {
  const ctx = thisArg == null ? globalThis : Object(thisArg);
  const key = Symbol('fn'); // unique key, cannot clash with existing props
  ctx[key] = fn;
  try {
    return ctx[key](...args);
  } finally {
    delete ctx[key];
  }
}

/** Like Function.prototype.bind, including partial application and `new` support. */
export function myBind(fn, thisArg, ...boundArgs) {
  function bound(...args) {
    // When called with `new`, ignore thisArg and construct normally.
    if (new.target) return new fn(...boundArgs, ...args);
    return fn.apply(thisArg, [...boundArgs, ...args]);
  }
  if (fn.prototype) bound.prototype = Object.create(fn.prototype);
  return bound;
}

/** Like Array.prototype.map (skips holes in sparse arrays, as the real one does). */
export function myMap(arr, callback, thisArg) {
  const out = new Array(arr.length);
  for (let i = 0; i < arr.length; i++) {
    if (i in arr) out[i] = callback.call(thisArg, arr[i], i, arr);
  }
  return out;
}

/** Like Array.prototype.filter */
export function myFilter(arr, predicate, thisArg) {
  const out = [];
  for (let i = 0; i < arr.length; i++) {
    if (i in arr && predicate.call(thisArg, arr[i], i, arr)) out.push(arr[i]);
  }
  return out;
}

/** Like Array.prototype.reduce, including the TypeError on an empty array with no initial value. */
export function myReduce(arr, reducer, ...init) {
  let i = 0;
  let acc;
  if (init.length > 0) {
    acc = init[0];
  } else {
    while (i < arr.length && !(i in arr)) i++;
    if (i >= arr.length) throw new TypeError('Reduce of empty array with no initial value');
    acc = arr[i++];
  }
  for (; i < arr.length; i++) {
    if (i in arr) acc = reducer(acc, arr[i], i, arr);
  }
  return acc;
}

/** What the `new` operator does, step by step. */
export function myNew(Ctor, ...args) {
  const obj = Object.create(Ctor.prototype);
  const result = Ctor.apply(obj, args);
  // If the constructor returns an object, that object wins.
  return result !== null && (typeof result === 'object' || typeof result === 'function') ? result : obj;
}

/** What `instanceof` does: walk the prototype chain. */
export function myInstanceOf(obj, Ctor) {
  if (obj === null || (typeof obj !== 'object' && typeof obj !== 'function')) return false;
  let proto = Object.getPrototypeOf(obj);
  while (proto !== null) {
    if (proto === Ctor.prototype) return true;
    proto = Object.getPrototypeOf(proto);
  }
  return false;
}
