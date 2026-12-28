import { describe, expect, it, vi } from 'vitest';

import {
  assignExistingKeys,
  bindMethods,
  getNestedValue,
  getNumberQueryParam,
  getQueryParam,
  safeJsonParse,
} from '../util';

class TestClass {
  public value: string;

  constructor(value: string) {
    this.value = value;
    bindMethods(this); // 调用通用方法
  }

  getValue() {
    return this.value;
  }

  setValue(newValue: string) {
    this.value = newValue;
  }
}

describe('bindMethods', () => {
  it('should bind methods to the instance correctly', () => {
    const instance = new TestClass('initial');

    // bindMethods 在运行时为方法补上实例绑定；unbound-method 是静态规则，
    // 看不到动态绑定，这里收窄成"可独立调用"的形状，运行时行为由断言验证。
    const { getValue } = instance as { getValue: () => string };

    // 检查 getValue 是否能正确调用，并且 this 绑定了 instance
    expect(getValue()).toBe('initial');
  });

  it('should bind multiple methods', () => {
    const instance = new TestClass('initial');

    const { getValue, setValue } = instance as {
      getValue: () => string;
      setValue: (value: string) => void;
    };

    // 检查 getValue 和 setValue 方法是否正确绑定了 this
    setValue('newValue');
    expect(getValue()).toBe('newValue');
  });

  it('should not bind non-function properties', () => {
    const instance = new TestClass('initial');

    // 检查普通属性是否保持原样
    expect(instance.value).toBe('initial');
  });

  it('should not bind constructor method', () => {
    const instance = new TestClass('test');

    // 检查 constructor 是否没有被绑定
    expect(instance.constructor.name).toBe('TestClass');
  });

  it('should not bind getter/setter properties', () => {
    class TestWithGetterSetter {
      get value() {
        return this._value;
      }

      set value(newValue: string) {
        this._value = newValue;
      }

      private _value: string = 'test';

      constructor() {
        bindMethods(this);
      }
    }

    const instance = new TestWithGetterSetter();
    const { value } = instance;

    // Getter 和 setter 不应被绑定
    expect(value).toBe('test');
  });
});

describe('getNestedValue', () => {
  interface UserProfile {
    age: number;
    name: string;
  }

  interface UserSettings {
    theme: string;
  }

  interface Data {
    user: {
      profile: UserProfile;
      settings: UserSettings;
    };
  }

  const data: Data = {
    user: {
      profile: {
        age: 25,
        name: 'Alice',
      },
      settings: {
        theme: 'dark',
      },
    },
  };

  it('should get a nested value when the path is valid', () => {
    const result = getNestedValue(data, 'user.profile.name');
    expect(result).toBe('Alice');
  });

  it('should return undefined for non-existent property', () => {
    const result = getNestedValue(data, 'user.profile.gender');
    expect(result).toBeUndefined();
  });

  it('should return undefined when accessing a non-existent deep path', () => {
    const result = getNestedValue(data, 'user.nonexistent.field');
    expect(result).toBeUndefined();
  });

  it('should return undefined if a middle level is undefined', () => {
    const result = getNestedValue({ user: undefined }, 'user.profile.name');
    expect(result).toBeUndefined();
  });

  it('should return the correct value for a nested setting', () => {
    const result = getNestedValue(data, 'user.settings.theme');
    expect(result).toBe('dark');
  });

  it('should work for a single-level path', () => {
    const result = getNestedValue({ a: 1, b: 2 }, 'b');
    expect(result).toBe(2);
  });

  it('should throw if path is empty', () => {
    expect(() => getNestedValue(data, '')).toThrow(
      'Path must be a non-empty string',
    );
  });

  it('should handle paths with array indexes', () => {
    const complexData = { list: [{ name: 'Item1' }, { name: 'Item2' }] };
    const result = getNestedValue(complexData, 'list.1.name');
    expect(result).toBe('Item2');
  });

  it('should return undefined when accessing an out-of-bounds array index', () => {
    const complexData = { list: [{ name: 'Item1' }] };
    const result = getNestedValue(complexData, 'list.2.name');
    expect(result).toBeUndefined();
  });
});

describe('getQueryParam', () => {
  it('should read query param from the given url', () => {
    expect(getQueryParam('id', 'http://127.0.0.1/pages/goods?id=12')).toBe(
      '12',
    );
    expect(getQueryParam('id', 'http://127.0.0.1/pages/goods')).toBe('');
  });

  it('should decode the url once before parsing', () => {
    const url = `http://127.0.0.1/?${encodeURIComponent('type=20&redirect=/a')}`;
    expect(getQueryParam('type', url)).toBe('20');
    expect(getQueryParam('redirect', url)).toBe('/a');
  });

  it('should return empty string for empty key or url', () => {
    expect(getQueryParam('', 'http://127.0.0.1/?id=1')).toBe('');
    expect(getQueryParam('id', '')).toBe('');
  });
});

describe('getNumberQueryParam', () => {
  it('should convert query param to number', () => {
    expect(getNumberQueryParam('id', 'http://127.0.0.1/?id=12')).toBe(12);
    expect(getNumberQueryParam('id', 'http://127.0.0.1/')).toBe(0);
    expect(getNumberQueryParam('id', 'http://127.0.0.1/?id=abc')).toBeNaN();
  });
});

describe('assignExistingKeys', () => {
  it('should only assign keys existing on target, and keep the reference', () => {
    const target: Record<string, any> = { a: 1, b: 2 };
    const ref = target;
    assignExistingKeys(target, { a: 3, c: 4 });
    expect(target).toBe(ref);
    expect(target).toEqual({ a: 3, b: 2 });
    expect('c' in target).toBe(false);
  });
});

describe('safeJsonParse', () => {
  it('should parse valid json', () => {
    expect(safeJsonParse('{"a":1}')).toEqual({ a: 1 });
    expect(safeJsonParse('[1,2]')).toEqual([1, 2]);
  });

  it('should warn and return the input when json is invalid', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(safeJsonParse('not json')).toBe('not json');
    expect(warn).toHaveBeenCalledTimes(1);
    warn.mockRestore();
  });
});
