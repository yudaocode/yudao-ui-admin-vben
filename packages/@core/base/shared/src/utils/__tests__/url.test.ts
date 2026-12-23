import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { isOpenableUrl, isUrl, openSafeUrl } from '../url';

describe('isUrl', () => {
  it.each([
    'http://example.com',
    'https://example.com/path?a=1#hash',
    'HTTPS://example.com',
    'http://127.0.0.1:8080/demo',
  ])('should accept http(s) url: %s', (url) => {
    expect(isUrl(url)).toBe(true);
  });

  it.each([
    'javascript:void(0)',
    ' JavaScript:void(0)',
    'data:text/html,demo',
    'blob:https://example.com/demo',
    'file:///demo.txt',
    'mailto:demo@example.com',
  ])('should reject other protocols: %s', (url) => {
    expect(isUrl(url)).toBe(false);
  });

  it.each(['', 'demo', '/system/user', '//example.com/demo'])(
    'should reject non-absolute url: "%s"',
    (url) => {
      expect(isUrl(url)).toBe(false);
    },
  );
});

describe('openSafeUrl', () => {
  let originalOpen: typeof window.open;

  beforeEach(() => {
    originalOpen = window.open;
    window.open = vi.fn();
  });

  afterEach(() => {
    window.open = originalOpen;
  });

  it.each(['/system/user', 'https://example.com/demo'])(
    'should keep opening relative and http(s) url: %s',
    (url) => {
      expect(isOpenableUrl(url)).toBe(true);

      openSafeUrl(url);

      expect(window.open).toHaveBeenCalledTimes(1);
    },
  );

  it.each(['', 'javascript:void(0)', 'data:text/html,demo'])(
    'should not open unsafe url: "%s"',
    (url) => {
      expect(isOpenableUrl(url)).toBe(false);

      openSafeUrl(url);

      expect(window.open).not.toHaveBeenCalled();
    },
  );
});
