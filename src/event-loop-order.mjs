// Predict the output before running: node src/event-loop-order.mjs
import { pathToFileURL } from 'node:url';

// Explained in README question "In what order does this code log?"

export function run(log = console.log) {
  log('1: sync start');

  setTimeout(() => log('6: timeout (macrotask)'), 0);

  Promise.resolve()
    .then(() => log('4: promise then (microtask)'))
    .then(() => log('5: second then (microtask)'));

  queueMicrotask(() => log('4b: queueMicrotask (microtask)'));

  (async () => {
    log('2: async function body runs synchronously until the first await');
    await null;
    log('4c: after await (microtask)');
  })();

  log('3: sync end');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) run();
