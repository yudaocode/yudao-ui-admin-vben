import type { VbenFormSchema } from '#/adapter/form';
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { CrmBusinessRespVO } from '#/api/crm/business';
import type { CrmStatisticsBusinessSummaryByStatusRespVO } from '#/api/crm/statistics/funnel';

import { DICT_TYPE } from '@vben/constants';
import { getIntDictOptions } from '@vben/hooks';
import { useUserStore } from '@vben/stores';
import { beginOfDay, endOfDay, formatDateTime, handleTree } from '@vben/utils';

import { getSimpleBusinessStatusTypeList } from '#/api/crm/business/status';
import { getSimpleDeptList } from '#/api/system/dept';
import { getSimpleUserList } from '#/api/system/user';
import { getRangePickerDefaultProps } from '#/utils';

const userStore = useUserStore();

export const funnelTabs = [
  {
    tab: '销售漏斗分析',
    key: 'funnel',
  },
  {
    tab: '新增商机分析',
    key: 'businessSummary',
  },
  {
    tab: '商机转化率分析',
    key: 'businessInversionRateSummary',
  },
]; // 销售漏斗统计的页签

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
      fieldName: 'interval',
      label: '时间间隔',
      component: 'Select',
      componentProps: {
        clearable: true,
        placeholder: '请选择时间间隔',
        options: getIntDictOptions(DICT_TYPE.DATE_INTERVAL),
      },
      defaultValue: 2,
    },
    {
      fieldName: 'statusTypeId',
      label: '商机组',
      component: 'ApiSelect',
      componentProps: {
        api: getSimpleBusinessStatusTypeList,
        clearable: true,
        labelField: 'name',
        valueField: 'id',
        placeholder: '请选择商机组',
      },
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
    {
      fieldName: 'userId',
      label: '员工',
      component: 'ApiSelect',
      componentProps: {
        api: async ({ deptId }: { deptId?: number }) => {
          if (!deptId) {
            return [];
          }
          const list = await getSimpleUserList();
          return list.filter((user) => user.deptId === deptId);
        },
        clearable: true,
        labelField: 'nickname',
        valueField: 'id',
        placeholder: '请选择员工',
      },
      dependencies: {
        triggerFields: ['deptId'],
        componentProps: (values) => ({ params: { deptId: values.deptId } }),
        trigger(_values, form) {
          void form.setFieldValue('userId', undefined);
        },
      },
    },
  ];
}

/** 列表的字段 */
export function useGridColumns(
  activeTabName: any,
):
  | VxeTableGridOptions<CrmBusinessRespVO>['columns']
  | VxeTableGridOptions<CrmStatisticsBusinessSummaryByStatusRespVO>['columns'] {
  switch (activeTabName) {
    case 'businessInversionRateSummary': {
      return [
        {
          type: 'seq',
          title: '序号',
        },
        {
          field: 'name',
          title: '商机名称',
          minWidth: 100,
        },
        {
          field: 'customerName',
          title: '客户名称',
          minWidth: 200,
        },
        {
          field: 'totalPrice',
          title: '商机金额（元）',
          minWidth: 200,
          formatter: 'formatYuan',
        },
        {
          field: 'dealTime',
          title: '预计成交日期',
          minWidth: 200,
          formatter: 'formatDateTime',
        },
        {
          field: 'ownerUserName',
          title: '负责人',
          minWidth: 200,
        },
        {
          field: 'ownerUserDeptName',
          title: '所属部门',
          minWidth: 200,
        },
        {
          field: 'contactLastTime',
          title: '最后跟进时间',
          minWidth: 200,
          formatter: 'formatDateTime',
        },
        {
          field: 'updateTime',
          title: '更新时间',
          minWidth: 200,
          formatter: 'formatDateTime',
        },
        {
          field: 'createTime',
          title: '创建时间',
          minWidth: 200,
          formatter: 'formatDateTime',
        },
        {
          field: 'creatorName',
          title: '创建人',
          minWidth: 100,
        },
        {
          field: 'statusTypeName',
          title: '商机状态组',
          minWidth: 100,
        },
        {
          field: 'statusName',
          title: '商机阶段',
          minWidth: 100,
        },
      ];
    }
    case 'businessSummary': {
      return [
        {
          type: 'seq',
          title: '序号',
        },
        {
          field: 'name',
          title: '商机名称',
          minWidth: 100,
        },
        {
          field: 'customerName',
          title: '客户名称',
          minWidth: 200,
        },
        {
          field: 'totalPrice',
          title: '商机金额（元）',
          minWidth: 200,
          formatter: 'formatYuan',
        },
        {
          field: 'dealTime',
          title: '预计成交日期',
          minWidth: 200,
          formatter: 'formatDateTime',
        },
        {
          field: 'ownerUserName',
          title: '负责人',
          minWidth: 200,
        },
        {
          field: 'ownerUserDeptName',
          title: '所属部门',
          minWidth: 200,
        },
        {
          field: 'contactLastTime',
          title: '最后跟进时间',
          minWidth: 200,
          formatter: 'formatDateTime',
        },
        {
          field: 'updateTime',
          title: '更新时间',
          minWidth: 200,
          formatter: 'formatDateTime',
        },
        {
          field: 'createTime',
          title: '创建时间',
          minWidth: 200,
          formatter: 'formatDateTime',
        },
        {
          field: 'creatorName',
          title: '创建人',
          minWidth: 100,
        },
        {
          field: 'statusTypeName',
          title: '商机状态组',
          minWidth: 100,
        },
        {
          field: 'statusName',
          title: '商机阶段',
          minWidth: 100,
        },
      ];
    }
    case 'funnel': {
      return [
        {
          type: 'seq',
          title: '序号',
        },
        {
          field: 'statusName',
          title: '阶段',
          minWidth: 160,
        },
        {
          field: 'statusPercent',
          title: '赢单率',
          minWidth: 120,
          formatter: ({ row }) => `${row.statusPercent || 0}%`,
        },
        {
          field: 'businessCount',
          title: '商机数',
          minWidth: 200,
        },
        {
          field: 'totalPrice',
          title: '商机总金额(元)',
          minWidth: 200,
          formatter: 'formatYuan',
        },
      ] satisfies VxeTableGridOptions<CrmStatisticsBusinessSummaryByStatusRespVO>['columns'];
    }
    default: {
      return [];
    }
  }
}
