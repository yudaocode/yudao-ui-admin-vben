import { formatYuan } from '@vben/utils';

const UPPERCASE_DIGITS = [
  '零',
  '壹',
  '贰',
  '叁',
  '肆',
  '伍',
  '陆',
  '柒',
  '捌',
  '玖',
];
const INTEGER_UNITS = ['', '拾', '佰', '仟'];
const GROUP_UNITS = ['', '万', '亿', '兆'];

/** 格式化四位整数分组的中文大写 */
function formatIntegerGroup(value: number) {
  let result = '';
  let zeroPending = false;
  for (let position = 3; position >= 0; position--) {
    const unitValue = 10 ** position;
    const digit = Math.floor(value / unitValue) % 10;
    if (digit === 0) {
      if (result && value % unitValue > 0) {
        zeroPending = true;
      }
      continue;
    }
    if (zeroPending) {
      result += UPPERCASE_DIGITS[0];
    }
    result += `${UPPERCASE_DIGITS[digit]}${INTEGER_UNITS[position]}`;
    zeroPending = false;
  }
  return result;
}

/** 格式化整数金额的中文大写 */
function formatIntegerAmount(value: number) {
  const groups: number[] = [];
  let remainingValue = value;
  while (remainingValue > 0) {
    groups.unshift(remainingValue % 10_000);
    remainingValue = Math.floor(remainingValue / 10_000);
  }

  let result = '';
  let zeroPending = false;
  groups.forEach((group, index) => {
    if (group === 0) {
      if (result) {
        zeroPending = true;
      }
      return;
    }
    if (result && (zeroPending || group < 1000)) {
      result += UPPERCASE_DIGITS[0];
    }
    result += `${formatIntegerGroup(group)}${GROUP_UNITS[groups.length - index - 1]}`;
    zeroPending = false;
  });
  return result;
}

/** 格式化金额的中文大写 */
export function formatUppercaseMoney(value: number) {
  if (!Number.isFinite(value)) {
    return '';
  }
  const amountInCents = Math.round(Math.abs(value) * 100);
  if (amountInCents === 0) {
    return '零元整';
  }

  const integerAmount = Math.floor(amountInCents / 100);
  const jiao = Math.floor((amountInCents % 100) / 10);
  const fen = amountInCents % 10;
  let result = integerAmount ? `${formatIntegerAmount(integerAmount)}元` : '';
  if (jiao === 0 && fen === 0) {
    result += '整';
  } else {
    if (jiao > 0) {
      result += `${UPPERCASE_DIGITS[jiao]}角`;
    } else if (integerAmount > 0 && fen > 0) {
      result += UPPERCASE_DIGITS[0];
    }
    if (fen > 0) {
      result += `${UPPERCASE_DIGITS[fen]}分`;
    }
  }
  return value < 0 ? `负${result}` : result;
}

/** 格式化财务金额：两位小数、千分位；缺值留白，0 显示 0.00 */
export function formatFmsAmount(value?: null | number | string) {
  return formatYuan(value, 2, true);
}

/** 格式化借贷发生额：未发生（缺值或为 0）的一侧留白 */
export function formatFmsEntryAmount(value?: null | number | string) {
  const amount = formatFmsAmount(value);
  return amount === '0.00' ? '' : amount;
}

/** 格式化财务数量：千分位，最多四位小数并去掉尾零；未启用数量核算时留白 */
export function formatFmsQuantity(
  value?: null | number | string,
  enabled = true,
) {
  return enabled ? trimFractionZeros(formatYuan(value, 4, true), 0) : '';
}

/** 格式化财务单价：千分位，最少两位、最多六位小数 */
export function formatFmsUnitPrice(value?: null | number | string) {
  return trimFractionZeros(formatYuan(value, 6, true), 2);
}

/** 表格列：财务金额 */
export const fmsAmountColumnFormatter = ({
  cellValue,
}: {
  cellValue?: null | number | string;
}) => formatFmsAmount(cellValue);

/** 表格列：借贷发生额，未发生的一侧留白 */
export const fmsEntryAmountColumnFormatter = ({
  cellValue,
}: {
  cellValue?: null | number | string;
}) => formatFmsEntryAmount(cellValue);

/** 表格列：财务数量 */
export const fmsQuantityColumnFormatter = ({
  cellValue,
}: {
  cellValue?: null | number | string;
}) => formatFmsQuantity(cellValue);

/** 表格列：借贷发生数量，未发生（缺值或为 0）的一侧留白 */
export const fmsEntryQuantityColumnFormatter = ({
  cellValue,
}: {
  cellValue?: null | number | string;
}) => {
  const quantity = formatFmsQuantity(cellValue);
  return quantity === '0' ? '' : quantity;
};

/** 表格列：财务单价 */
export const fmsUnitPriceColumnFormatter = ({
  cellValue,
}: {
  cellValue?: null | number | string;
}) => formatFmsUnitPrice(cellValue);

/** 去掉超出最少位数的小数尾零 */
function trimFractionZeros(text: string, minDigits: number) {
  const pointIndex = text.indexOf('.');
  if (pointIndex === -1) {
    return text;
  }
  let end = text.length;
  while (end > pointIndex + 1 + minDigits && text[end - 1] === '0') end--;
  return text.slice(0, end === pointIndex + 1 ? pointIndex : end);
}

/** 格式化汇率 */
export function formatExchangeRate(value?: null | number | string) {
  return Number(value || 0).toLocaleString('zh-CN', {
    useGrouping: false,
    minimumFractionDigits: 2,
    maximumFractionDigits: 6,
  });
}

/** 格式化科目余额 */
export function formatSubjectBalance(
  value?: null | number | string,
  direction?: string,
) {
  return `${direction ? `${direction} ` : ''}${Number(value || 0).toFixed(2)}`;
}
