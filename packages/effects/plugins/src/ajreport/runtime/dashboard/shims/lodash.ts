/**
 * 源工程从 lodash-es 导入的几个函数：cloneDeep、isEqual 用 @vben-core/shared/utils 已有的实现（@vben/utils 转出的就是它，同为 lodash 语义），
 * uniq、omit 只按运行时的用法（数组去重、去掉对象的顶层键）实现，不引入新依赖
 */
export { cloneDeep, isEqual } from '@vben-core/shared/utils';

/** 去重，保留第一次出现的顺序（SameValueZero，同 lodash uniq） */
export function uniq<T>(array: null | readonly T[] | undefined): T[] {
  return array ? [...new Set(array)] : [];
}

/** 浅拷贝对象并去掉指定的顶层键（运行时只按顶层键名使用） */
export function omit<T extends Record<string, any>>(
  obj: null | T | undefined,
  ...keys: (string | string[])[]
): Partial<T> {
  const omitted = new Set(keys.flat());
  return Object.fromEntries(
    Object.entries(obj ?? {}).filter(([key]) => !omitted.has(key)),
  ) as Partial<T>;
}
