export interface ShortcutsType {
  text: string;
  value: string;
}

/** 范围：秒到年是数字，周是 1-7 的字符串 */
export interface CronRange<T = number> {
  start: T | undefined;
  end: T | undefined;
}

/** 间隔：start 是起点（周为第几周），end 是间隔（周为星期几的字符串） */
export interface CronLoop<T = number> {
  start: number | undefined;
  end: T | undefined;
}

export interface CronItem {
  type: string;
  range: CronRange;
  loop: CronLoop;
  appoint: string[];
}

export interface CronWeekItem {
  type: string;
  range: CronRange<string>;
  loop: CronLoop<string>;
  last: string;
  appoint: string[];
}

export interface CronValue {
  second: CronItem;
  minute: CronItem;
  hour: CronItem;
  day: CronItem;
  month: CronItem;
  week: CronWeekItem;
  year: CronItem;
}

export interface WeekOption {
  value: string;
  label: string;
}

export interface CronData {
  second: string[];
  minute: string[];
  hour: string[];
  day: string[];
  month: string[];
  week: WeekOption[];
  year: string[];
}
