import dayjs from 'dayjs';
import timezone from 'dayjs/plugin/timezone.js';
import utc from 'dayjs/plugin/utc.js';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  dateColumnFormatter,
  formatDate,
  formatDateTime,
  formatDuration,
  formatMsDuration,
  formatSeconds,
  getCurrentTimezone,
  getDateRange,
  getDayRange,
  getLast1Year,
  getLastNDays,
  getLastWeekRange,
  getSystemTimezone,
  getThisMonthRange,
  getThisWeekRange,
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

    it('dateColumnFormatter keeps timestamp 0 and blanks empty values', () => {
      expect(dateColumnFormatter(null, null, 0)).toBe(formatDate(0));
      expect(dateColumnFormatter(null, null, 0)).not.toBe('');
      expect(dateColumnFormatter(null, null, null)).toBe('');
      expect(dateColumnFormatter(null, null, '')).toBe('');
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
  // 快捷日期范围
  // ===============================
  describe('shortcut date ranges', () => {
    /** 把范围格式化成本地时间文本，便于断言起止边界 */
    function format(range: [dayjs.Dayjs, dayjs.Dayjs]) {
      return range.map((date) => date.format('YYYY-MM-DD HH:mm:ss.SSS'));
    }

    /** 按本地时间固定「现在」 */
    function mockNow(...args: [number, number, number, number?]) {
      vi.useFakeTimers();
      vi.setSystemTime(new Date(args[0], args[1] - 1, args[2], args[3] ?? 10));
    }

    afterEach(() => {
      vi.useRealTimers();
    });

    it('should cover whole local days and keep Dayjs', () => {
      const range = getDateRange('2026-12-01 12:00:00', new Date(2026, 11, 3));
      expect(range.every((date) => dayjs.isDayjs(date))).toBe(true);
      expect(format(range)).toEqual([
        '2026-12-01 00:00:00.000',
        '2026-12-03 23:59:59.999',
      ]);
    });

    it('should end last N days at yesterday', () => {
      mockNow(2026, 12, 16); // 周三
      expect(format(getLastNDays(1))).toEqual([
        '2026-12-15 00:00:00.000',
        '2026-12-15 23:59:59.999',
      ]);
      expect(format(getLastNDays(7))).toEqual([
        '2026-12-09 00:00:00.000',
        '2026-12-15 23:59:59.999',
      ]);
      expect(format(getLastNDays(30))).toEqual([
        '2026-11-16 00:00:00.000',
        '2026-12-15 23:59:59.999',
      ]);
      expect(format(getDayRange(new Date(), 0))).toEqual([
        '2026-12-16 00:00:00.000',
        '2026-12-16 23:59:59.999',
      ]);
      expect(format(getDayRange(new Date(), -1))).toEqual(
        format(getLastNDays(1)),
      );
    });

    it('should start this week on Monday and end at yesterday', () => {
      mockNow(2026, 12, 16, 0); // 周三 00:00
      expect(format(getThisWeekRange())).toEqual([
        '2026-12-14 00:00:00.000',
        '2026-12-15 23:59:59.999',
      ]);
      expect(format(getLastWeekRange())).toEqual([
        '2026-12-07 00:00:00.000',
        '2026-12-13 23:59:59.999',
      ]);
      expect(format(getThisMonthRange())).toEqual([
        '2026-12-01 00:00:00.000',
        '2026-12-15 23:59:59.999',
      ]);
    });

    it('should treat Sunday as the last day of the week', () => {
      mockNow(2026, 12, 13, 23); // 周日 23:00
      expect(format(getThisWeekRange())).toEqual([
        '2026-12-07 00:00:00.000',
        '2026-12-12 23:59:59.999',
      ]);
      expect(format(getLastWeekRange())).toEqual([
        '2026-11-30 00:00:00.000',
        '2026-12-06 23:59:59.999',
      ]);
    });

    it('should not reverse ranges on Monday or the first day of month', () => {
      mockNow(2026, 12, 14); // 周一
      expect(format(getThisWeekRange())).toEqual([
        '2026-12-14 00:00:00.000',
        '2026-12-14 23:59:59.999',
      ]);
      mockNow(2026, 12, 1); // 月初，周二
      expect(format(getThisMonthRange())).toEqual([
        '2026-12-01 00:00:00.000',
        '2026-12-01 23:59:59.999',
      ]);
      expect(format(getThisWeekRange())).toEqual([
        '2026-11-30 00:00:00.000',
        '2026-11-30 23:59:59.999',
      ]);
    });

    it('should count last 1 year by calendar year rather than 365 days', () => {
      mockNow(2024, 3, 1); // 闰年，365 天前是 2023-03-02
      expect(format(getLast1Year())).toEqual([
        '2023-03-01 00:00:00.000',
        '2024-02-29 23:59:59.999',
      ]);
      mockNow(2024, 2, 29);
      expect(format(getLast1Year())).toEqual([
        '2023-02-28 00:00:00.000',
        '2024-02-28 23:59:59.999',
      ]);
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

describe('formatSeconds', () => {
  it('空值和非有限值返回空串，0 显示 00:00', () => {
    expect(formatSeconds()).toBe('');
    expect(formatSeconds(null)).toBe('');
    expect(formatSeconds(Number.NaN)).toBe('');
    expect(formatSeconds(0)).toBe('00:00');
  });

  it('分钟累计，不进位到小时', () => {
    expect(formatSeconds(75.9)).toBe('01:15');
    expect(formatSeconds(3725)).toBe('62:05');
  });
});

describe('formatMsDuration', () => {
  it('空值和非有限值返回空串，0 显示 0 ms', () => {
    expect(formatMsDuration()).toBe('');
    expect(formatMsDuration(null)).toBe('');
    expect(formatMsDuration(Number.NaN)).toBe('');
    expect(formatMsDuration(Number.POSITIVE_INFINITY)).toBe('');
    expect(formatMsDuration(0)).toBe('0 ms');
  });

  it('不足 1 秒显示整数毫秒，否则按秒固定 2 位小数', () => {
    expect(formatMsDuration(120.4)).toBe('120 ms');
    expect(formatMsDuration(999)).toBe('999 ms');
    expect(formatMsDuration(1000)).toBe('1.00 s');
    expect(formatMsDuration(1234)).toBe('1.23 s');
  });
});
