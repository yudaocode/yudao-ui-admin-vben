import dayjs from 'dayjs';
import timezone from 'dayjs/plugin/timezone.js';
import utc from 'dayjs/plugin/utc.js';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  formatDate,
  formatDateTime,
  formatDuration,
  getCurrentTimezone,
  getSystemTimezone,
  isDate,
  isDayjsObject,
  setCurrentTimezone,
} from '../date';

dayjs.extend(utc);
dayjs.extend(timezone);

describe('dateUtils', () => {
  const sampleISO = '2024-10-30T12:34:56Z';
  const sampleTimestamp = Date.parse(sampleISO);

  beforeEach(() => {
    // 重置时区
    dayjs.tz.setDefault();
    setCurrentTimezone(); // 重置为系统默认
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  // ===============================
  // formatDate
  // ===============================
  describe('formatDate', () => {
    it('should format a valid ISO date string', () => {
      const formatted = formatDate(sampleISO, 'YYYY/MM/DD');
      expect(formatted).toMatch(/2024\/10\/30/);
    });

    it('should format a timestamp correctly', () => {
      const formatted = formatDate(sampleTimestamp);
      expect(formatted).toMatch(/2024-10-30/);
    });

    it('should format a Date object', () => {
      const formatted = formatDate(new Date(sampleISO));
      expect(formatted).toMatch(/2024-10-30/);
    });

    it('should format a dayjs object', () => {
      const formatted = formatDate(dayjs(sampleISO));
      expect(formatted).toMatch(/2024-10-30/);
    });

    it('should return emptyText if date is invalid', () => {
      expect(formatDate('not-a-date')).toBe('');
      expect(formatDate('not-a-date', 'YYYY-MM-DD', '-')).toBe('-');
      expect(formatDate(Number.NaN, 'YYYY-MM-DD', '-')).toBe('-');
    });

    it('should convert ISO strings with offset to the current timezone', () => {
      setCurrentTimezone('Asia/Shanghai');
      expect(formatDate('2024-10-30T20:34:56+08:00', 'YYYY-MM-DD HH:mm')).toBe(
        '2024-10-30 20:34',
      );
      expect(formatDate(sampleISO, 'YYYY-MM-DD HH:mm:ss')).toBe(
        '2024-10-30 20:34:56',
      );
    });

    it('should apply given format', () => {
      const formatted = formatDate(sampleISO, 'YYYY-MM-DD HH:mm');
      expect(formatted).toMatch(/\d{4}-\d{2}-\d{2} \d{2}:\d{2}/);
    });

    it('should return emptyText for empty values', () => {
      expect(formatDate(undefined)).toBe('');
      expect(formatDate(null as any, 'YYYY-MM-DD', '-')).toBe('-');
      expect(formatDate('', 'YYYY-MM-DD', '-')).toBe('-');
    });

    it('should treat 0 as a valid timestamp', () => {
      setCurrentTimezone('UTC');
      expect(formatDate(0)).toBe('1970-01-01');
    });

    it('should not shift calendar date strings across timezones', () => {
      setCurrentTimezone('America/New_York');
      expect(formatDate('2024-05-01')).toBe('2024-05-01');
      expect(formatDate('2024-05', 'YYYY-MM')).toBe('2024-05');
    });
  });

  // ===============================
  // formatDateTime
  // ===============================
  describe('formatDateTime', () => {
    it('should format date into full datetime', () => {
      const result = formatDateTime(sampleISO);
      expect(result).toMatch(/2024-10-30 \d{2}:\d{2}:\d{2}/);
    });

    it('should return emptyText for empty values', () => {
      expect(formatDateTime(undefined, '-')).toBe('-');
    });

    it('should format to seconds like the former formatDate(time) callers', () => {
      setCurrentTimezone('UTC');
      expect(formatDateTime(0)).toBe('1970-01-01 00:00:00');
      expect(formatDateTime(sampleTimestamp)).toBe('2024-10-30 12:34:56');
      expect(formatDateTime('not-a-date', '-')).toBe('-');
    });
  });

  // ===============================
  // isDate
  // ===============================
  describe('isDate', () => {
    it('should return true for Date instances', () => {
      expect(isDate(new Date())).toBe(true);
    });

    it('should return false for non-Date values', () => {
      expect(isDate('2024-10-30')).toBe(false);
      expect(isDate(null)).toBe(false);
      expect(isDate(undefined)).toBe(false);
    });
  });

  // ===============================
  // isDayjsObject
  // ===============================
  describe('isDayjsObject', () => {
    it('should return true for dayjs objects', () => {
      expect(isDayjsObject(dayjs())).toBe(true);
    });

    it('should return false for other values', () => {
      expect(isDayjsObject(new Date())).toBe(false);
      expect(isDayjsObject('string')).toBe(false);
    });
  });

  // ===============================
  // getSystemTimezone
  // ===============================
  describe('getSystemTimezone', () => {
    it('should return a valid IANA timezone string', () => {
      const tz = getSystemTimezone();
      expect(typeof tz).toBe('string');
      expect(tz).toMatch(/^[A-Z]+\/[A-Z_]+/i);
    });
  });

  // ===============================
  // setCurrentTimezone / getCurrentTimezone
  // ===============================
  describe('setCurrentTimezone & getCurrentTimezone', () => {
    it('should set and retrieve the current timezone', () => {
      setCurrentTimezone('Asia/Shanghai');
      expect(getCurrentTimezone()).toBe('Asia/Shanghai');
    });

    it('should reset to system timezone when called with no args', () => {
      const guessed = getSystemTimezone();
      setCurrentTimezone();
      expect(getCurrentTimezone()).toBe(guessed);
    });

    it('should update dayjs default timezone', () => {
      setCurrentTimezone('America/New_York');
      const d = dayjs('2024-01-01T00:00:00Z');
      // 校验时区转换生效（小时变化）
      expect(d.tz().format('HH')).not.toBe('00');
    });
  });

  // ===============================
  // formatDuration
  // ===============================
  describe('formatDuration', () => {
    it('should show real 0 milliseconds as 0 seconds', () => {
      expect(formatDuration(0)).toBe('0 秒');
      expect(formatDuration(999)).toBe('0 秒');
    });

    it('should format each unit', () => {
      expect(formatDuration(1000)).toBe('1 秒');
      expect(formatDuration(61_000)).toBe('1 分钟');
      expect(formatDuration(3_600_000)).toBe('1 小时 0 分钟');
      expect(formatDuration(90_061_000)).toBe('1 天1 小时 1 分钟');
    });
  });
});
