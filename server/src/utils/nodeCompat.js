// Node 23+ removed these deprecated util helpers, but @tensorflow/tfjs-node still calls them.
// Import this file BEFORE anything that imports @tensorflow/tfjs-node.
import util from 'node:util';

const shims = {
  isNullOrUndefined: (v) => v === null || v === undefined,
  isArray: Array.isArray,
  isBoolean: (v) => typeof v === 'boolean',
  isNull: (v) => v === null,
  isNumber: (v) => typeof v === 'number',
  isString: (v) => typeof v === 'string',
  isUndefined: (v) => v === undefined,
  isObject: (v) => v !== null && typeof v === 'object',
  isFunction: (v) => typeof v === 'function',
};

for (const [name, fn] of Object.entries(shims)) {
  if (typeof util[name] !== 'function') util[name] = fn;
}