import type { VbenFormSchema } from '#/adapter/form';
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { CrmStatisticsRankRespVO } from '#/api/crm/statistics/rank';

import { useUserStore } from '@vben/stores';
import { beginOfDay, endOfDay, formatDateTime, handleTree } from '@vben/utils';

import { getSimpleDeptList } from '#/api/system/dept';
import { getRangePickerDefaultProps } from '#/utils';

const userStore = useUserStore();

export const rankTabs = [
  {
    tab: '合同金额排行',
    key: 'contractPriceRank',
  },
  {
    tab: '回款金额排行',
    key: 'receivablePriceRank',
  },
  {
    tab: '签约合同排行',
    key: 'contractCountRank',
  },
  {
    tab: '产品销量排行',
    key: 'productSalesRank',
  },
  {
    tab: '新增客户数排行',
    key: 'customerCountRank',
  },
  {
    tab: '新增联系人数排行',
    key: 'contactCountRank',
  },
  {
    tab: '跟进次数排行',
    key: 'followCountRank',
  },
  {
    tab: '跟进客户数排行',
    key: 'followCustomerCountRank',
  },
]; // 排行榜统计的页签

/** 列表的搜索表单 */
export function useGridFormSchema(): VbenFormSchema[] {
  return [
    {
      fieldName: 'times',
      label: '时间范围',
      component: 'RangePicker',
      componentProps: {
        ...getRangePickerDefaultProps(),
        clearable: false,
      },
      defaultValue: [
        formatDateTime(beginOfDay(new Date(Date.now() - 3600 * 1000 * 24 * 7))),
        formatDateTime(endOfDay(new Date(Date.now() - 3600 * 1000 * 24))),
      ],
    },
    {
      fieldName: 'deptId',
      label: '归属部门',
      component: 'ApiTreeSelect',
      componentProps: {
        checkStrictly: true,
        api: async () => {
          const data = await getSimpleDeptList();
          return handleTree(data);
        },
        labelField: 'name',
        valueField: 'id',
        childrenField: 'children',
        defaultExpandAll: true,
        placeholder: '请选择归属部门',
      },
      defaultValue: userStore.userInfo?.deptId,
    },
  ];
}

/** 列表的字段 */
export function useGridColumns(
  activeTabName: any,
): VxeTableGridOptions<CrmStatisticsRankRespVO>['columns'] {
  switch (activeTabName) {
    case 'contactCountRank': {
      return [
        {
          type: 'seq',
          title: '公司排名',
        },
        {
          field: 'nickname',
          title: '创建人',
          minWidth: 200,
        },
        {
          field: 'deptName',
          title: '部门',
          minWidth: 200,
        },
        {
          field: 'count',
          title: '新增联系人数（个）',
          minWidth: 200,
        },
      ];
    }
    case 'contractCountRank': {
      return [
        {
          type: 'seq',
          title: '公司排名',
        },
        {
          field: 'nickname',
          title: '签订人',
          minWidth: 200,
        },
        {
          field: 'deptName',
          title: '部门',
          minWidth: 200,
        },
        {
          field: 'count',
          title: '签约合同数（个）',
          minWidth: 200,
        },
      ];
    }
    case 'contractPriceRank': {
      return [
        {
          type: 'seq',
          title: '公司排名',
        },
        {
          field: 'nickname',
          title: '签订人',
          minWidth: 200,
        },
        {
          field: 'deptName',
          title: '部门',
          minWidth: 200,
        },
        {
          field: 'count',
          title: '合同金额（元）',
          minWidth: 200,
          formatter: 'formatYuan',
        },
      ];
    }
    case 'customerCountRank': {
      return [
        {
          type: 'seq',
          title: '公司排名',
        },
        {
          field: 'nickname',
          title: '创建人',
          minWidth: 200,
        },
        {
          field: 'deptName',
          title: '部门',
          minWidth: 200,
        },
        {
          field: 'count',
          title: '新增客户数（个）',
          minWidth: 200,
        },
      ];
    }
    case 'followCountRank': {
      return [
        {
          type: 'seq',
          title: '公司排名',
        },
        {
          field: 'nickname',
          title: '员工',
          minWidth: 200,
        },
        {
          field: 'deptName',
          title: '部门',
          minWidth: 200,
        },
        {
          field: 'count',
          title: '跟进次数（次）',
          minWidth: 200,
        },
      ];
    }
    case 'followCustomerCountRank': {
      return [
        {
          type: 'seq',
          title: '公司排名',
        },
        {
          field: 'nickname',
          title: '员工',
          minWidth: 200,
        },
        {
          field: 'deptName',
          title: '部门',
          minWidth: 200,
        },
        {
          field: 'count',
          title: '跟进客户数（个）',
          minWidth: 200,
        },
      ];
    }
    case 'productSalesRank': {
      return [
        {
          type: 'seq',
          title: '公司排名',
        },
        {
          field: 'nickname',
          title: '员工',
          minWidth: 200,
        },
        {
          field: 'deptName',
          title: '部门',
          minWidth: 200,
        },
        {
          field: 'count',
          title: '产品销量',
          minWidth: 200,
        },
      ];
    }
    case 'receivablePriceRank': {
      return [
        {
          type: 'seq',
          title: '公司排名',
        },
        {
          field: 'nickname',
          title: '签订人',
          minWidth: 200,
        },
        {
          field: 'deptName',
          title: '部门',
          minWidth: 200,
        },
        {
          field: 'count',
          title: '回款金额（元）',
          minWidth: 200,
          formatter: 'formatYuan',
        },
      ];
    }
    default: {
      return [];
    }
  }
}
