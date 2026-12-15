import { describe, expect, it } from 'vitest';

import { ID_CARD_REGEX } from '../regex';
import { isMobile } from '../validator';

describe('isMobile', () => {
  it('matches the whole value', () => {
    expect(isMobile('13812345678')).toBe(true);
    expect(isMobile('+8613812345678')).toBe(true);
    expect(isMobile('abc13812345678xyz')).toBe(false);
    expect(isMobile('138123456789')).toBe(false);
  });
});

describe('iD_CARD_REGEX', () => {
  it('accepts 15 or 18 digits with optional trailing X', () => {
    expect(ID_CARD_REGEX.test('110105491231002')).toBe(true);
    expect(ID_CARD_REGEX.test('11010519491231002X')).toBe(true);
    expect(ID_CARD_REGEX.test('110105194912310021')).toBe(true);
    expect(ID_CARD_REGEX.test('1101051949123100211')).toBe(false);
    expect(ID_CARD_REGEX.test('a110105491231002')).toBe(false);
  });
});
