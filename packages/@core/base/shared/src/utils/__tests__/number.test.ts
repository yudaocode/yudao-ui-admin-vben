import { describe, expect, it } from 'vitest';

import {
  basisPointsToPercent,
  discountToPercent,
  fenToYuan,
  fenToYuanFormatter,
  formatCount,
  formatDecimal,
  formatFenToYuan,
  formatPercent,
  formatRatioAsPercent,
  formatYuan,
  percentToBasisPoints,
  percentToDiscount,
  percentToRatio,
  yuanToFen,
} from '../number';

describe('formatDecimal', () => {
  it('默认保留两位并补足尾零', () => {
    expect(formatDecimal(0.6)).toBe('0.60');
    expect(formatDecimal(0.6, 4)).toBe('0.6000');
    expect(formatDecimal(12.345, 0)).toBe('12');
  });

  it('按十进制四舍五入，半值远离零', () => {
    expect(formatDecimal(1.005)).toBe('1.01');
    expect(formatDecimal(-1.005)).toBe('-1.01');
    expect(formatDecimal(2.5, 0)).toBe('3');
    expect(formatDecimal(-2.5, 0)).toBe('-3');
    expect(formatDecimal(9.995)).toBe('10.00');
  });

  it('消除负零，处理科学计数法', () => {
    expect(formatDecimal(-0.001)).toBe('0.00');
    expect(formatDecimal(-0)).toBe('0.00');
    expect(formatDecimal(5.55e-17)).toBe('0.00');
    expect(formatDecimal(1e21)).toBe('1000000000000000000000.00');
  });

  it('缺值和非法值留白，0 保留', () => {
    expect(formatDecimal(0)).toBe('0.00');
    expect(formatDecimal('0')).toBe('0.00');
    expect(formatDecimal(undefined)).toBe('');
    expect(formatDecimal(null)).toBe('');
    expect(formatDecimal('')).toBe('');
    expect(formatDecimal('   ')).toBe('');
    expect(formatDecimal('abc')).toBe('');
    expect(formatDecimal('1,234.5')).toBe('');
    expect(formatDecimal(Number.NaN)).toBe('');
    expect(formatDecimal(Number.POSITIVE_INFINITY)).toBe('');
  });

  it('接受未分组的十进制字符串', () => {
    expect(formatDecimal('12.345')).toBe('12.35');
    expect(formatDecimal(' -1.005 ')).toBe('-1.01');
    expect(formatDecimal('.5')).toBe('0.50');
  });

  it('非法精度回退到默认值', () => {
    expect(formatDecimal(1, -1)).toBe('1.00');
    expect(formatDecimal(1, 1.5)).toBe('1.00');
    expect(formatDecimal(1, {} as unknown as number)).toBe('1.00');
  });
});

describe('formatCount', () => {
  it('默认保留三位', () => {
    expect(formatCount(12.5)).toBe('12.500');
    expect(formatCount(12.5, 2)).toBe('12.50');
    expect(formatCount(0)).toBe('0.000');
    expect(formatCount(undefined)).toBe('');
  });
});

describe('formatYuan', () => {
  it('默认两位不分组', () => {
    expect(formatYuan(1234.5)).toBe('1234.50');
    expect(formatYuan(12.5, 4)).toBe('12.5000');
    expect(formatYuan(0)).toBe('0.00');
    expect(formatYuan(null)).toBe('');
  });

  it('分组只影响显示，跨进位正确', () => {
    expect(formatYuan(1234.5, 2, true)).toBe('1,234.50');
    expect(formatYuan(999_999.995, 2, true)).toBe('1,000,000.00');
    expect(formatYuan(-1_234_567.005, 2, true)).toBe('-1,234,567.01');
    expect(formatYuan(999.995, 2, false)).toBe('1000.00');
    expect(formatYuan(-0.004, 2, true)).toBe('0.00');
  });

  it('仅 true 开启分组，误传的真值不分组', () => {
    expect(formatYuan(1234.5, 2, 1 as unknown as boolean)).toBe('1234.50');
    expect(formatYuan(1234.5, 2, 'true' as unknown as boolean)).toBe(
      '1234.50',
    );
    expect(formatYuan(1234.5, 2, {} as unknown as boolean)).toBe('1234.50');
  });
});

describe('formatFenToYuan', () => {
  it('分转元展示', () => {
    expect(formatFenToYuan(123_450)).toBe('1234.50');
    expect(formatFenToYuan(1250)).toBe('12.50');
    expect(formatFenToYuan(1250, 4)).toBe('12.5000');
    expect(formatFenToYuan('1')).toBe('0.01');
    expect(formatFenToYuan(0)).toBe('0.00');
    expect(formatFenToYuan(-5)).toBe('-0.05');
    expect(formatFenToYuan(0.5)).toBe('0.01');
    expect(formatFenToYuan(-0.4)).toBe('0.00');
  });

  it('缺值和非法值留白', () => {
    expect(formatFenToYuan(undefined)).toBe('');
    expect(formatFenToYuan(null)).toBe('');
    expect(formatFenToYuan('')).toBe('');
    expect(formatFenToYuan('x')).toBe('');
  });

  it('表格列 formatter 带 ￥ 前缀', () => {
    expect(fenToYuanFormatter(null, null, 1250, null)).toBe('￥12.50');
    expect(fenToYuanFormatter(null, null, '1250', null)).toBe('￥12.50');
    expect(fenToYuanFormatter(null, null, undefined, null)).toBe('');
    expect(fenToYuanFormatter(null, null, ' ', null)).toBe('');
  });
});

describe('formatPercent', () => {
  it('已有百分数只补小数位', () => {
    expect(formatPercent(0.6)).toBe('0.60');
    expect(formatPercent(13)).toBe('13.00');
    expect(formatPercent(13, 0)).toBe('13');
    expect(formatPercent(0)).toBe('0.00');
    expect(formatPercent(undefined)).toBe('');
  });
});

describe('formatRatioAsPercent', () => {
  it('按部分与总量计算占比', () => {
    expect(formatRatioAsPercent(1, 4)).toBe('25.00');
    expect(formatRatioAsPercent(82, 320)).toBe('25.63');
    expect(formatRatioAsPercent(0.25, 1)).toBe('25.00');
    expect(formatRatioAsPercent(1, 3, 1)).toBe('33.3');
    expect(formatRatioAsPercent('1', '8')).toBe('12.50');
  });

  it('小数输入按十进制精确舍入，半值远离零', () => {
    expect(formatRatioAsPercent(0.17, 5.44)).toBe('3.13');
    expect(formatRatioAsPercent('0.17', '5.44')).toBe('3.13');
    expect(formatRatioAsPercent(-0.17, 5.44)).toBe('-3.13');
    expect(formatRatioAsPercent(0.17, -5.44)).toBe('-3.13');
    expect(formatRatioAsPercent(-82, -320)).toBe('25.63');
    expect(formatRatioAsPercent(-82, 320)).toBe('-25.63');
    expect(formatRatioAsPercent(1, 8, 1)).toBe('12.5');
    expect(formatRatioAsPercent(1, 16, 1)).toBe('6.3');
    expect(formatRatioAsPercent(-1, 16, 1)).toBe('-6.3');
    expect(formatRatioAsPercent(2, 3, 0)).toBe('67');
  });

  it('兼容科学计数法、零和非法精度', () => {
    expect(formatRatioAsPercent('1.7e-1', '5.44')).toBe('3.13');
    expect(formatRatioAsPercent(1.7e-7, 5.44e-6)).toBe('3.13');
    expect(formatRatioAsPercent('8.2E1', '3.2e2')).toBe('25.63');
    expect(formatRatioAsPercent(0, 5)).toBe('0.00');
    expect(formatRatioAsPercent(-0.0001, 100)).toBe('0.00');
    expect(formatRatioAsPercent(1, 3, -1)).toBe('33.33');
    expect(formatRatioAsPercent(1, 3, 1.5)).toBe('33.33');
  });

  it('超出安全整数时回退浮点计算', () => {
    expect(formatRatioAsPercent(1e20, 4e20)).toBe('25.00');
    expect(formatRatioAsPercent(0.1 + 0.2, 1)).toBe('30.00');
    expect(formatRatioAsPercent('1e-30', 1)).toBe('0.00');
    expect(formatRatioAsPercent('1e-30', '4e-30')).toBe('25.00');
  });

  it('分母为 0 时按 0 展示，缺值留白', () => {
    expect(formatRatioAsPercent(5, 0)).toBe('0.00');
    expect(formatRatioAsPercent(5, '0.000')).toBe('0.00');
    expect(formatRatioAsPercent(undefined, 4)).toBe('');
    expect(formatRatioAsPercent(1, null)).toBe('');
    expect(formatRatioAsPercent('', 4)).toBe('');
    expect(formatRatioAsPercent('abc', 4)).toBe('');
    expect(formatRatioAsPercent(1, '1,000')).toBe('');
  });
});

describe('金额、基点、折扣换算', () => {
  it('fenToYuan 返回数字', () => {
    expect(fenToYuan(1250)).toBe(12.5);
    expect(fenToYuan('1')).toBe(0.01);
    expect(fenToYuan(undefined)).toBe(0);
  });

  it('yuanToFen 保持 Math.round 契约', () => {
    expect(yuanToFen(12.5)).toBe(1250);
    expect(yuanToFen('0.1')).toBe(10);
    expect(yuanToFen(undefined)).toBe(0);
  });

  it('percentToRatio 百分数转比例', () => {
    expect(percentToRatio(13)).toBe(0.13);
    expect(percentToRatio(2.5)).toBe(0.025);
    expect(percentToRatio(0)).toBe(0);
    expect(percentToRatio(100)).toBe(1);
  });

  it('基点与百分数互转', () => {
    expect(basisPointsToPercent(8000)).toBe(80);
    expect(basisPointsToPercent(1234)).toBe(12.34);
    expect(percentToBasisPoints(80)).toBe(8000);
    expect(percentToBasisPoints(12.34)).toBe(1234);
  });

  it('折扣券百分数与折数互转', () => {
    expect(percentToDiscount(80)).toBe(8);
    expect(percentToDiscount(85)).toBe(8.5);
    expect(discountToPercent(8)).toBe(80);
    expect(discountToPercent(0.7)).toBe(7);
    expect(discountToPercent(9.9)).toBe(99);
  });
});
