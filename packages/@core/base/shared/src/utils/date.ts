import dayjs from 'dayjs';
import timezone from 'dayjs/plugin/timezone.js';
import utc from 'dayjs/plugin/utc.js';

dayjs.extend(utc);
dayjs.extend(timezone);

type FormatDate = Date | dayjs.Dayjs | number | string;

type Format =
  | 'HH'
  | 'HH:mm'
  | 'HH:mm:ss'
  | 'YYYY'
  | 'YYYY-MM'
  | 'YYYY-MM-DD'
  | 'YYYY-MM-DD HH'
  | 'YYYY-MM-DD HH:mm'
  | 'YYYY-MM-DD HH:mm:ss'
  | (string & {});

/** 纯日历日期（YYYY-MM、YYYY-MM-DD 字符串），格式化时不做时区换算 */
const CALENDAR_DATE_REGEX = /^\d{4}-\d{2}(?:-\d{2})?$/;

/**
 * 格式化日期，默认只展示日期
 *
 * @param time 时间；数字 0 是合法时间戳
 * @param format 格式
 * @param emptyText 空值、空串和无法解析的输入返回的文案
 */
export function formatDate(
  time?: FormatDate,
  format: Format = 'YYYY-MM-DD',
  emptyText = '',
) {
  if (time === undefined || time === null || time === '') {
    return emptyText;
  }
  const date = dayjs.isDayjs(time) ? time : dayjs(time);
  if (!date.isValid()) {
    return emptyText;
  }
  const isCalendarDate =
    typeof time === 'string' && CALENDAR_DATE_REGEX.test(time);
  return (isCalendarDate ? date : date.tz()).format(format);
}

/** 格式化日期时间，展示到秒；规则同 formatDate */
export function formatDateTime(time?: FormatDate, emptyText = '') {
  return formatDate(time, 'YYYY-MM-DD HH:mm:ss', emptyText);
}

/** 将毫秒时间戳转换为设置了 value-format="x" 的 DatePicker 接受的字符串值。 */
export function toTimestampPickerValue(
  value?: Date | null | number | string,
): string | undefined {
  if (value === null || value === undefined || value === '') {
    return undefined;
  }
  return String(value instanceof Date ? value.getTime() : value);
}

/** 将设置了 value-format="x" 的 DatePicker 回传值转换为毫秒时间戳。 */
export function fromTimestampPickerValue(value: unknown): number | undefined {
  if (value === null || value === undefined || value === '') {
    return undefined;
  }
  const primitiveTimestamp =
    typeof value === 'number' || typeof value === 'string'
      ? Number(value)
      : Number.NaN;
  const timestamp = dayjs.isDayjs(value) ? value.valueOf() : primitiveTimestamp;
  return Number.isFinite(timestamp) ? timestamp : undefined;
}

/**
 * 按 dayjs 格式串格式化日期，默认 YYYY-MM-DD HH:mm:ss
 *
 * 与 formatDateTime 不同：不做时区换算，按本地时间格式化
 *
 * @param date 时间；数字 0 是合法时间戳
 * @param format 格式
 * @returns 格式化结果；空值、空串和无法解析的输入返回 ''
 */
export function formatDateWithPattern(
  date?: dayjs.ConfigType,
  format = 'YYYY-MM-DD HH:mm:ss',
): string {
  if (date === undefined || date === null || date === '') {
    return '';
  }
  const value = dayjs(date);
  return value.isValid() ? value.format(format) : '';
}

export function isDate(value: any): value is Date {
  return value instanceof Date;
}

export function isDayjsObject(value: any): value is dayjs.Dayjs {
  return dayjs.isDayjs(value);
}

/**
 * element plus 的表格列时间 Formatter 实现，按 formatDate 默认的 YYYY-MM-DD 格式
 *
 * @param _row
 * @param _column
 * @param cellValue 字段值
 */
export function dateColumnFormatter(
  _row: any,
  _column: any,
  cellValue: any,
): string {
  return formatDate(cellValue);
}

/**
 * 获取当前时区
 * @returns 当前时区
 */
export const getSystemTimezone = () => {
  return dayjs.tz.guess();
};

/**
 * 自定义设置的时区
 */
let currentTimezone = getSystemTimezone();

/**
 * 设置默认时区
 * @param timezone
 */
export const setCurrentTimezone = (timezone?: string) => {
  currentTimezone = timezone || getSystemTimezone();
  dayjs.tz.setDefault(currentTimezone);
};

/**
 * 获取设置的时区
 * @returns 设置的时区
 */
export const getCurrentTimezone = () => {
  return currentTimezone;
};

/**
 * 把 antd TimePicker / DatePicker `@update:value` 回传的值统一成字符串。
 *
 * antd 在设置了 `value-format` 后实际只会回传字符串，
 * 但 `@update:value` 的类型仍包含 `Dayjs`，调用方需要做一次类型归一。
 *
 * - 空值（null / undefined / '' / 0）返回 ''
 * - 已经是字符串：原样返回（保持 `value-format` 已格式化的结果）
 * - 兜底的 Dayjs：调用 `.format()` 转默认 ISO 字符串
 */
export function dayjsToString(
  value: dayjs.Dayjs | null | string | undefined,
): string {
  if (!value) {
    return '';
  }
  return typeof value === 'string' ? value : value.format();
}

/**
 * 按 yyyy-MM-dd 风格的格式串格式化日期；空值返回 ''
 *
 * @param {Date | number | string} time 需要转换的时间
 * @param {string} fmt 需要转换的格式 如 yyyy-MM-dd、yyyy-MM-dd HH:mm:ss
 */
export function formatDateByPattern(time: Date | number | string, fmt: string) {
  if (time) {
    const date = new Date(time);
    const o = {
      'M+': date.getMonth() + 1,
      'd+': date.getDate(),
      'H+': date.getHours(),
      'm+': date.getMinutes(),
      's+': date.getSeconds(),
      'q+': Math.floor((date.getMonth() + 3) / 3),
      S: date.getMilliseconds(),
    };
    const yearMatch = fmt.match(/y+/);
    if (yearMatch) {
      fmt = fmt.replace(
        yearMatch[0],
        `${date.getFullYear()}`.slice(4 - yearMatch[0].length),
      );
    }
    for (const k in o) {
      const match = fmt.match(new RegExp(`(${k})`));
      if (match) {
        fmt = fmt.replace(
          match[0],
          match[0].length === 1
            ? (o[k as keyof typeof o] as any)
            : `00${o[k as keyof typeof o]}`.slice(
                `${o[k as keyof typeof o]}`.length,
              ),
        );
      }
    }
    return fmt;
  } else {
    return '';
  }
}

/**
 * 获取当前日期是第几周
 * @param dateTime 当前传入的日期值
 * @returns 返回第几周数字值
 */
export function getWeek(dateTime: Date): number {
  const temptTime = new Date(dateTime);
  // 周几
  const weekday = temptTime.getDay() || 7;
  // 周1+5天=周六
  temptTime.setDate(temptTime.getDate() - weekday + 1 + 5);
  let firstDay = new Date(temptTime.getFullYear(), 0, 1);
  const dayOfWeek = firstDay.getDay();
  let spendDay = 1;
  if (dayOfWeek !== 0) spendDay = 7 - dayOfWeek + 1;
  firstDay = new Date(temptTime.getFullYear(), 0, 1 + spendDay);
  const d = Math.ceil((temptTime.valueOf() - firstDay.valueOf()) / 86_400_000);
  return Math.ceil(d / 7);
}

/**
 * 将时间转换为 `几秒前`、`几分钟前`、`几小时前`、`几天前`
 * @param param 当前时间，new Date() 格式或者字符串时间格式
 * @param format 需要转换的时间格式字符串
 * @description param 10秒：  10 * 1000
 * @description param 1分：   60 * 1000
 * @description param 1小时： 60 * 60 * 1000
 * @description param 24小时：60 * 60 * 24 * 1000
 * @description param 3天：   60 * 60* 24 * 1000 * 3
 * @returns 返回拼接后的时间字符串
 */
export function formatRelativeTime(
  param: Date | string,
  format = 'YYYY-MM-DD HH:mm:ss',
): string {
  // 传入格式处理、存储转换值
  let s: number, t: any;
  // 获取js 时间戳
  let time: number = Date.now();
  // 是否是对象
  typeof param === 'string' || typeof param === 'object'
    ? (t = new Date(param).getTime())
    : (t = param);
  // 当前时间戳 - 传入时间戳
  time = Number.parseInt(`${time - t}`);
  if (time < 10_000) {
    // 10秒内
    return '刚刚';
  } else if (time < 60_000 && time >= 10_000) {
    // 超过10秒少于1分钟内
    s = Math.floor(time / 1000);
    return `${s}秒前`;
  } else if (time < 3_600_000 && time >= 60_000) {
    // 超过1分钟少于1小时
    s = Math.floor(time / 60_000);
    return `${s}分钟前`;
  } else if (time < 86_400_000 && time >= 3_600_000) {
    // 超过1小时少于24小时
    s = Math.floor(time / 3_600_000);
    return `${s}小时前`;
  } else if (time < 259_200_000 && time >= 86_400_000) {
    // 超过1天少于3天内
    s = Math.floor(time / 86_400_000);
    return `${s}天前`;
  } else {
    // 超过3天
    const date =
      typeof param === 'string' || typeof param === 'object'
        ? new Date(param)
        : param;
    return formatDate(date, format);
  }
}

/**
 * 时间问候语
 * @param param 当前时间，new Date() 格式
 * @description param 调用 `formatAxis(new Date())` 输出 `上午好`
 * @returns 返回拼接后的时间字符串
 */
export function formatAxis(param: Date): string {
  const hour: number = new Date(param).getHours();
  if (hour < 6) return '凌晨好';
  else if (hour < 9) return '早上好';
  else if (hour < 12) return '上午好';
  else if (hour < 14) return '中午好';
  else if (hour < 17) return '下午好';
  else if (hour < 19) return '傍晚好';
  else if (hour < 22) return '晚上好';
  else return '夜里好';
}

/**
 * 将毫秒时长转换成时间字符串。例如说，xx 分钟
 *
 * @param ms 毫秒
 * @returns {string} 字符串
 */
export function formatDuration(ms: number): string {
  const day = Math.floor(ms / (24 * 60 * 60 * 1000));
  const hour = Math.floor(ms / (60 * 60 * 1000) - day * 24);
  const minute = Math.floor(ms / (60 * 1000) - day * 24 * 60 - hour * 60);
  const second = Math.floor(
    ms / 1000 - day * 24 * 60 * 60 - hour * 60 * 60 - minute * 60,
  );
  if (day > 0) {
    return `${day} 天${hour} 小时 ${minute} 分钟`;
  }
  if (hour > 0) {
    return `${hour} 小时 ${minute} 分钟`;
  }
  if (minute > 0) {
    return `${minute} 分钟`;
  }
  return second > 0 ? `${second} 秒` : `0 秒`;
}

/**
 * 将秒数格式化为 mm:ss，分钟累计、不进位到小时，例如 75 秒为 01:15
 *
 * @param seconds 秒数；空值和非有限值返回空串，0 显示 00:00
 */
export function formatSeconds(seconds?: null | number): string {
  if (seconds === undefined || seconds === null || !Number.isFinite(seconds)) {
    return '';
  }
  const total = Math.max(0, Math.floor(seconds));
  const minute = Math.floor(total / 60);
  const second = total % 60;
  return `${String(minute).padStart(2, '0')}:${String(second).padStart(2, '0')}`;
}

/**
 * 格式化毫秒耗时：不足 1 秒显示整数毫秒（120 ms），否则按秒保留 2 位小数（1.00 s）
 *
 * @param ms 毫秒；空值和非有限值返回空串，0 显示 0 ms
 */
export function formatMsDuration(ms?: null | number): string {
  if (ms === undefined || ms === null || !Number.isFinite(ms)) {
    return '';
  }
  const rounded = Math.round(ms);
  return rounded < 1000 ? `${rounded} ms` : `${(ms / 1000).toFixed(2)} s`;
}

/**
 * 设置起始日期，时间为00:00:00
 * @param param 传入日期
 * @returns 带时间00:00:00的日期
 */
export function beginOfDay(param: Date): Date {
  return new Date(
    param.getFullYear(),
    param.getMonth(),
    param.getDate(),
    0,
    0,
    0,
  );
}

/**
 * 设置结束日期，时间为23:59:59
 * @param param 传入日期
 * @returns 带时间23:59:59的日期
 */
export function endOfDay(param: Date): Date {
  return new Date(
    param.getFullYear(),
    param.getMonth(),
    param.getDate(),
    23,
    59,
    59,
  );
}

/**
 * 计算两个日期间隔天数
 * @param param1 日期1
 * @param param2 日期2
 */
export function betweenDay(param1: Date, param2: Date): number {
  param1 = convertDate(param1);
  param2 = convertDate(param2);
  // 计算差值
  return Math.floor((param2.getTime() - param1.getTime()) / (24 * 3600 * 1000));
}

/**
 * 日期计算
 * @param param1 日期
 * @param param2 添加的时间
 */
export function addTime(param1: Date, param2: number): Date {
  param1 = convertDate(param1);
  return new Date(param1.getTime() + param2);
}

/**
 * 日期转换
 * @param param 日期
 */
export function convertDate(param: Date | string): Date {
  if (typeof param === 'string') {
    return new Date(param);
  }
  return param;
}

/**
 * 指定的两个日期, 是否为同一天
 * @param a 日期 A
 * @param b 日期 B
 */
export function isSameDay(a: dayjs.ConfigType, b: dayjs.ConfigType): boolean {
  if (!a || !b) return false;

  const aa = dayjs(a);
  const bb = dayjs(b);
  return (
    aa.year() === bb.year() &&
    aa.month() === bb.month() &&
    aa.date() === bb.date()
  );
}

/**
 * 获取一天的开始时间、截止时间
 * @param date 日期
 * @param days 天数
 */
export function getDayRange(
  date: dayjs.ConfigType,
  days: number,
): [dayjs.Dayjs, dayjs.Dayjs] {
  const day = dayjs(date).add(days, 'd');
  return getDateRange(day, day);
}

/**
 * 获取最近 N 天的开始时间、截止时间，截止昨天
 * @param days 天数
 */
export function getLastNDays(days: number): [dayjs.Dayjs, dayjs.Dayjs] {
  const today = dayjs();
  return getDateRange(today.subtract(days, 'd'), today.subtract(1, 'd'));
}

/** 获取本周一，不随 dayjs 语言的周起始日变化 */
function getWeekStart(today: dayjs.Dayjs): dayjs.Dayjs {
  return today.subtract((today.day() + 6) % 7, 'd');
}

/** 获取从指定日期截止昨天的范围；起始日是今天时截止今天，避免逆序范围 */
function getRangeUntilYesterday(
  beginDate: dayjs.Dayjs,
  today: dayjs.Dayjs,
): [dayjs.Dayjs, dayjs.Dayjs] {
  return getDateRange(
    beginDate,
    beginDate.isSame(today, 'd') ? today : today.subtract(1, 'd'),
  );
}

/** 获取本周的开始时间、截止时间，从周一截止昨天 */
export function getThisWeekRange(): [dayjs.Dayjs, dayjs.Dayjs] {
  const today = dayjs();
  return getRangeUntilYesterday(getWeekStart(today), today);
}

/** 获取上周一至上周日的开始时间、截止时间 */
export function getLastWeekRange(): [dayjs.Dayjs, dayjs.Dayjs] {
  const weekStart = getWeekStart(dayjs());
  return getDateRange(weekStart.subtract(7, 'd'), weekStart.subtract(1, 'd'));
}

/** 获取本月的开始时间、截止时间，从月初截止昨天 */
export function getThisMonthRange(): [dayjs.Dayjs, dayjs.Dayjs] {
  const today = dayjs();
  return getRangeUntilYesterday(today.startOf('M'), today);
}

/**
 * 获取最近1年的开始时间、截止时间，按自然年回推，截止昨天
 */
export function getLast1Year(): [dayjs.Dayjs, dayjs.Dayjs] {
  const today = dayjs();
  return getDateRange(today.subtract(1, 'y'), today.subtract(1, 'd'));
}

/**
 * 获取指定日期的开始时间、截止时间（本地时间的当日 00:00:00.000 至 23:59:59.999）
 * @param beginDate 开始日期
 * @param endDate 截止日期
 */
export function getDateRange(
  beginDate: dayjs.ConfigType,
  endDate: dayjs.ConfigType,
): [dayjs.Dayjs, dayjs.Dayjs] {
  return [dayjs(beginDate).startOf('d'), dayjs(endDate).endOf('d')];
}
