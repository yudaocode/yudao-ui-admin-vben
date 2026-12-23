import type { VbenFormSchema } from '#/adapter/form';

import { useUserStore } from '@vben/stores';
import { handleTree } from '@vben/utils';

import { getSimpleDeptList } from '#/api/system/dept';
import { getSimpleUserList } from '#/api/system/user';

const userStore = useUserStore();

export const performanceTabs = [
  {
    tab: '员工合同数量统计',
    key: 'ContractCountPerformance',
  },
  {
    tab: '员工合同金额统计',
    key: 'ContractPricePerformance',
  },
  {
    tab: '员工回款金额统计',
    key: 'ReceivablePricePerformance',
  },
  {
    tab: '合同汇总表',
    key: 'ContractSummary',
  },
]; // 员工业绩统计的页签

/** 列表的搜索表单 */
export function useGridFormSchema(): VbenFormSchema[] {
  return [
    {
      fieldName: 'time',
      label: '选择年份',
      component: 'DatePicker',
      componentProps: {
        type: 'year',
        format: 'YYYY',
        valueFormat: 'YYYY',
        placeholder: '请选择年份',
        clearable: false,
      },
      defaultValue: new Date().getFullYear().toString(),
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
        labelField: 'nickname',
        valueField: 'id',
        placeholder: '请选择员工',
        clearable: true,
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
