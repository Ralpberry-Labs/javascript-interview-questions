// Small data-structure exercises that come up in JavaScript rounds.

/** Minimal event emitter: on, off, once, emit. */
export class EventEmitter {
  #listeners = new Map();

  on(event, listener) {
    if (!this.#listeners.has(event)) this.#listeners.set(event, []);
    this.#listeners.get(event).push(listener);
    return () => this.off(event, listener); // handy unsubscribe function
  }

  off(event, listener) {
    const list = this.#listeners.get(event);
    if (!list) return;
    const i = list.findIndex((l) => l === listener || l.original === listener);
    if (i !== -1) list.splice(i, 1);
    if (list.length === 0) this.#listeners.delete(event);
  }

  once(event, listener) {
    const wrapper = (...args) => {
      this.off(event, wrapper);
      listener(...args);
    };
    wrapper.original = listener; // lets off(event, listener) remove a pending once()
    return this.on(event, wrapper);
  }

  emit(event, ...args) {
    const list = this.#listeners.get(event);
    if (!list) return false;
    // Copy first: listeners may remove themselves while we iterate.
    for (const listener of [...list]) listener(...args);
    return true;
  }
}

/**
 * LRU cache using Map insertion order: get() moves a key to the end,
 * the first key is always the least recently used. O(1) get and set.
 */
export class LRUCache {
  #map = new Map();
  constructor(capacity) {
    if (capacity < 1) throw new RangeError('capacity must be >= 1');
    this.capacity = capacity;
  }
  get(key) {
    if (!this.#map.has(key)) return undefined;
    const value = this.#map.get(key);
    this.#map.delete(key);
    this.#map.set(key, value);
    return value;
  }
  set(key, value) {
    if (this.#map.has(key)) this.#map.delete(key);
    this.#map.set(key, value);
    if (this.#map.size > this.capacity) {
      this.#map.delete(this.#map.keys().next().value);
    }
    return this;
  }
  get size() {
    return this.#map.size;
  }
  keys() {
    return [...this.#map.keys()];
  }
}
