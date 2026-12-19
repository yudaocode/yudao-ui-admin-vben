import { afterEach, describe, expect, it, vi } from 'vitest';

import * as utils from '..';
import { buildShortId, buildUUID } from '../id';
import { getStableObjectKey } from '../util';

describe('buildShortId', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should join prefix, random, sequence and timestamp', () => {
    vi.spyOn(Date, 'now').mockReturnValue(1_700_000_000_000);
    vi.spyOn(Math, 'random').mockReturnValue(0.5);

    const first = buildShortId('crm-product');
    const second = buildShortId('crm-product');

    expect(first).toMatch(/^crm-product_500000000\d+1700000000000$/);
    const firstSeq = Number(
      first.slice('crm-product_500000000'.length, -'1700000000000'.length),
    );
    const secondSeq = Number(
      second.slice('crm-product_500000000'.length, -'1700000000000'.length),
    );
    expect(secondSeq).toBe(firstSeq + 1);
  });

  it('should keep the leading underscore when prefix is empty', () => {
    expect(buildShortId()).toMatch(/^_\d+$/);
  });

  it('should generate unique ids', () => {
    const ids = new Set(Array.from({ length: 1000 }, () => buildShortId('x')));
    expect(ids.size).toBe(1000);
  });

  it('should be the default generator of getStableObjectKey', () => {
    expect(getStableObjectKey({})).toMatch(/^_\d+$/);
  });
});

describe('buildUUID', () => {
  it('should return a 32 char v4 uuid without hyphens', () => {
    expect(buildUUID()).toMatch(/^[\da-f]{12}4[\da-f]{3}[89ab][\da-f]{15}$/);
  });
});

describe('utils barrel', () => {
  it('should export buildShortId without the old alias', () => {
    expect(utils.buildShortId).toBe(buildShortId);
    expect(utils.buildUUID).toBe(buildUUID);
    expect('buildShortUUID' in utils).toBe(false);
  });
});
