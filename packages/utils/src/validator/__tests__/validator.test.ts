import { describe, expect, it } from 'vitest';

import { HTTP_URL_REGEX, ID_CARD_REGEX, MAC_REGEX } from '../regex';
import { isEmail, isMobile } from '../validator';

describe('isMobile', () => {
  it.each([
    '13812345678',
    '14012345678',
    '14712345678',
    '15012345678',
    '16612345678',
    '17012345678',
    '18912345678',
    '19012345678',
    '19912345678',
  ])('accepts mainland mobile %s', (value) => {
    expect(isMobile(value)).toBe(true);
  });

  it.each([
    '+8613812345678',
    '8613812345678',
    '013812345678',
    'abc13812345678xyz',
    '1381234567',
    '138123456789',
    '12812345678',
    '14212345678',
    '15412345678',
    '16312345678',
    '17912345678',
    '19412345678',
    '138 1234 5678',
    '010-12345678',
  ])('rejects %s', (value) => {
    expect(isMobile(value)).toBe(false);
  });

  it.each([undefined, null, '', '   '])('rejects empty value %j', (value) => {
    expect(isMobile(value)).toBe(false);
  });

  it('does not trim the value', () => {
    expect(isMobile(' 13812345678')).toBe(false);
    expect(isMobile('13812345678 ')).toBe(false);
    expect(isMobile('13812345678\n')).toBe(false);
  });
});

describe('isEmail', () => {
  it.each([
    'user@example.com',
    'USER@Example.COM',
    'user+alias@example.com',
    'first.last@mail.example.co.uk',
    "o'brien@example.com",
    'user_name-1@my-domain.technology',
    '123@163.com',
    `user@${'a'.repeat(63)}.com`,
  ])('accepts %s', (value) => {
    expect(isEmail(value)).toBe(true);
  });

  it.each([
    'user',
    'user@',
    '@example.com',
    'user@localhost',
    'user@@example.com',
    '.user@example.com',
    'user.@example.com',
    'us..er@example.com',
    'user@example..com',
    'user@-example.com',
    'user@example-.com',
    'user@exa_mple.com',
    'us er@example.com',
    'a@example.com,b@example.com',
    '用户@example.com',
    `user@${'a'.repeat(64)}.com`,
  ])('rejects %s', (value) => {
    expect(isEmail(value)).toBe(false);
  });

  it.each([undefined, null, '', '   '])('rejects empty value %j', (value) => {
    expect(isEmail(value)).toBe(false);
  });

  it('does not trim the value', () => {
    expect(isEmail(' user@example.com')).toBe(false);
    expect(isEmail('user@example.com ')).toBe(false);
    expect(isEmail('user@example.com\n')).toBe(false);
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

describe('mAC_REGEX', () => {
  it.each(['00:11:22:33:44:55', '00-11-22-33-44-55', 'aA:Bb:cC:Dd:eE:Ff'])(
    'accepts %s',
    (value) => {
      expect(MAC_REGEX.test(value)).toBe(true);
    },
  );

  it.each([
    '',
    '00:11:22-33-44-55',
    '00:11:22:33:44',
    '00:11:22:33:44:55:66',
    '001122334455',
    '0g:11:22:33:44:55',
    ' 00:11:22:33:44:55',
  ])('rejects %j', (value) => {
    expect(MAC_REGEX.test(value)).toBe(false);
  });
});

describe('hTTP_URL_REGEX', () => {
  it.each([
    'http://example.com',
    'HTTPS://Example.com/hook?key=1',
    'https://github.com/yudaocode/ai-skills.git',
  ])('accepts %s', (value) => {
    expect(HTTP_URL_REGEX.test(value)).toBe(true);
  });

  it.each([
    '',
    'https://',
    'example.com',
    'ftp://example.com',
    'git@github.com:yudaocode/ai-skills.git',
    'https://example.com/a b',
    ' https://example.com',
  ])('rejects %j', (value) => {
    expect(HTTP_URL_REGEX.test(value)).toBe(false);
  });
});
