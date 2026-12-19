import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { FmsSubjectRespVO } from '#/api/fms/config/subject';
import type { FmsLedgerQuantityDetailRespVO } from '#/api/fms/ledger';

import {
  fmsAmountColumnFormatter,
  fmsEntryAmountColumnFormatter,
  fmsEntryQuantityColumnFormatter,
  fmsQuantityColumnFormatter,
  formatFmsUnitPrice,
} from '#/views/fms/utils';

/** 获得汇总行样式类名（期初、本期合计、本年累计等非明细行） */
export function getLedgerRowClassName({
  row,
}: {
  row: FmsLedgerQuantityDetailRespVO;
}) {
  return row.rowType === 2 ? '' : 'fms-ledger-summary-row';
}

/** 过滤出数量核算科目树 */
export function filterQuantitySubjects(
  subjects: FmsSubjectRespVO[],
): FmsSubjectRespVO[] {
  return subjects.flatMap((subject) => {
    const children = filterQuantitySubjects(subject.children || []);
    return subject.quantityAccounting ? [{ ...subject, children }] : children;
  });
}

/** 构建数值列 */
function buildNumberColumn(
  field: string,
  title: string,
  width: number,
  formatter: (params: { cellValue?: null | number | string }) => string,
) {
  return {
    field,
    title,
    width,
    align: 'right' as const,
    formatter,
  };
}

/** 构建单价列，按数量和金额实时计算 */
function buildUnitPriceColumn(
  title: string,
  getUnitPrice: (row: FmsLedgerQuantityDetailRespVO) => number | undefined,
) {
  return {
    title,
    width: 110,
    align: 'right' as const,
    formatter: ({ row }: { row: FmsLedgerQuantityDetailRespVO }) =>
      formatFmsUnitPrice(getUnitPrice(row)),
  };
}

/** 列表字段 */
export function useGridColumns(): VxeTableGridOptions<FmsLedgerQuantityDetailRespVO>['columns'] {
  return [
    { field: 'accountDate', title: '日期', width: 110, align: 'center' },
    {
      field: 'voucherNumber',
      title: '凭证字号',
      width: 110,
      align: 'center',
      slots: { default: 'voucherNumber' },
    },
    { field: 'digest', title: '摘要', minWidth: 160 },
    {
      title: '借方发生额',
      align: 'center',
      children: [
        buildNumberColumn(
          'debitQuantity',
          '数量',
          105,
          fmsEntryQuantityColumnFormatter,
        ),
        buildUnitPriceColumn('单价', (row) =>
          row.debitQuantity ? row.debitAmount / row.debitQuantity : undefined,
        ),
        buildNumberColumn(
          'debitAmount',
          '金额',
          125,
          fmsEntryAmountColumnFormatter,
        ),
      ],
    },
    {
      title: '贷方发生额',
      align: 'center',
      children: [
        buildNumberColumn(
          'creditQuantity',
          '数量',
          105,
          fmsEntryQuantityColumnFormatter,
        ),
        buildUnitPriceColumn('单价', (row) =>
          row.creditQuantity
            ? row.creditAmount / row.creditQuantity
            : undefined,
        ),
        buildNumberColumn(
          'creditAmount',
          '金额',
          125,
          fmsEntryAmountColumnFormatter,
        ),
      ],
    },
    {
      title: '余额',
      align: 'center',
      children: [
        {
          field: 'balanceDirection',
          title: '方向',
          width: 70,
          align: 'center',
        },
        buildNumberColumn(
          'balanceQuantity',
          '数量',
          105,
          fmsQuantityColumnFormatter,
        ),
        buildUnitPriceColumn('单价', (row) =>
          row.balanceQuantity ? row.balance / row.balanceQuantity : undefined,
        ),
        buildNumberColumn('balance', '金额', 125, fmsAmountColumnFormatter),
      ],
    },
  ];
}
