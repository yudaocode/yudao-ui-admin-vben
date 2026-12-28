import { formatDateWithPattern } from '@vben/utils';

/** 格式化科目展示名称 */
export function formatSubjectDisplay(
  code?: string,
  name?: string,
  auxiliaryNames: (string | undefined)[] = [],
) {
  if (!code && !name) {
    return '';
  }
  const names = auxiliaryNames.filter(Boolean);
  return `${code || ''} ${name || ''}${names.length > 0 ? ` / ${names.join('、')}` : ''}`;
}

/** 构建会计期间导出文件名 */
export function buildPeriodFilename(
  title: string,
  startMonth: string,
  endMonth: string,
) {
  const period =
    startMonth === endMonth ? startMonth : `${startMonth}至${endMonth}`;
  return `${title}-${period}.xls`;
}

/** 格式化会计期间文案 */
export function formatPeriodLabel(startMonth: string, endMonth: string) {
  const startLabel = formatDateWithPattern(`${startMonth}-01`, 'YYYY年第MM期');
  const endLabel = formatDateWithPattern(`${endMonth}-01`, 'YYYY年第MM期');
  return startLabel === endLabel ? startLabel : `${startLabel} 至 ${endLabel}`;
}
