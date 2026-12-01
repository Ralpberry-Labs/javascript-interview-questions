import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import { myCall, myBind, myMap, myFilter, myReduce, myNew, myInstanceOf } from '../src/polyfills.mjs';
import { EventEmitter, LRUCache } from '../src/structures.mjs';
import { run } from '../src/event-loop-order.mjs';

function greet(greeting, punct) {
  return `${greeting}, ${this.name}${punct}`;
}

test('myCall and myBind set this and pass arguments', () => {
  const user = { name: 'Ada' };
  assert.equal(myCall(greet, user, 'Hi', '!'), 'Hi, Ada!');
  assert.deepEqual(Object.getOwnPropertySymbols(user), [], 'temporary key removed');
  const hello = myBind(greet, user, 'Hello');
  assert.equal(hello('?'), 'Hello, Ada?');
});

test('myBind works with new', () => {
  function Point(x, y) {
    this.x = x;
    this.y = y;
  }
  const AtX1 = myBind(Point, { ignored: true }, 1);
  const p = new AtX1(2);
  assert.deepEqual({ ...p }, { x: 1, y: 2 });
  assert.ok(p instanceof Point);
});

test('array method polyfills match the built-ins, including sparse arrays', () => {
  const arr = [1, , 3, 4]; // eslint-disable-line no-sparse-arrays
  const double = (n) => n * 2;
  assert.deepEqual(myMap(arr, double), arr.map(double));
  assert.equal(1 in myMap(arr, double), false);
  assert.deepEqual(myFilter(arr, (n) => n > 1), arr.filter((n) => n > 1));
  assert.equal(myReduce(arr, (a, b) => a + b), arr.reduce((a, b) => a + b));
  assert.equal(myReduce([], (a, b) => a + b, 10), 10);
  assert.throws(() => myReduce([], (a, b) => a + b), TypeError);
});

test('myNew and myInstanceOf behave like the operators', () => {
  function Animal(name) {
    this.name = name;
  }
  Animal.prototype.speak = function () {
    return `${this.name} speaks`;
  };
  const a = myNew(Animal, 'Rex');
  assert.equal(a.speak(), 'Rex speaks');
  assert.ok(myInstanceOf(a, Animal));
  assert.ok(myInstanceOf(a, Object));
  assert.ok(!myInstanceOf(a, Array));
  assert.ok(!myInstanceOf(42, Number));
  function ReturnsObject() {
    return { custom: true };
  }
  assert.deepEqual(myNew(ReturnsObject), { custom: true });
});

test('EventEmitter on, off, once, emit', () => {
  const e = new EventEmitter();
  const a = mock.fn();
  const b = mock.fn();
  const unsubscribe = e.on('x', a);
  e.once('x', b);
  assert.equal(e.emit('x', 1), true);
  e.emit('x', 2);
  assert.equal(a.mock.callCount(), 2);
  assert.equal(b.mock.callCount(), 1);
  unsubscribe();
  assert.equal(e.emit('x', 3), false);

  const c = mock.fn();
  e.once('y', c);
  e.off('y', c); // removing a pending once() by the original function
  e.emit('y');
  assert.equal(c.mock.callCount(), 0);
});

test('LRUCache evicts the least recently used key', () => {
  const cache = new LRUCache(2);
  cache.set('a', 1).set('b', 2);
  cache.get('a'); // a is now most recent
  cache.set('c', 3); // evicts b
  assert.deepEqual(cache.keys(), ['a', 'c']);
  assert.equal(cache.get('b'), undefined);
  assert.equal(cache.size, 2);
});

test('event loop order: sync, then microtasks in queue order, then macrotasks', async () => {
  const lines = [];
  run((line) => lines.push(line.split(':')[0]));
  await new Promise((r) => setTimeout(r, 10));
  assert.deepEqual(lines, ['1', '2', '3', '4', '4b', '4c', '5', '6']);
});
