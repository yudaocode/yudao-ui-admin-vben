/** 源工程 @/utils/is 里运行时用到的几项，语义与源一致 */
const is = (val: unknown, type: string) =>
  Object.prototype.toString.call(val) === `[object ${type}]`;

export const isObject = (val: any): val is Record<any, any> =>
  val !== null && is(val, 'Object');

export const isString = (val: unknown): val is string => is(val, 'String');

export const isNumber = (val: unknown): val is number => is(val, 'Number');

export const isClient = typeof window !== 'undefined';

export const isEmpty = (val: any): boolean => {
  if (val === null || val === undefined) {
    return true;
  }
  if (Array.isArray(val) || isString(val)) {
    return val.length === 0;
  }
  if (val instanceof Map || val instanceof Set) {
    return val.size === 0;
  }
  if (isObject(val)) {
    return Object.keys(val).length === 0;
  }
  return false;
};
