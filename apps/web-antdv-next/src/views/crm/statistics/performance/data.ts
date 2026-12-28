import type { VbenFormSchema } from '#/adapter/form';

import { markRaw } from 'vue';

import { useUserStore } from '@vben/stores';

import { DeptUserSelect } from '#/views/crm/statistics/components';
import { DeptSelect } from '#/views/system/dept/components';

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
        picker: 'year',
        format: 'YYYY',
        valueFormat: 'YYYY',
        placeholder: '请选择年份',
        allowClear: false,
      },
      defaultValue: new Date().getFullYear().toString(),
    },
    {
      fieldName: 'deptId',
      label: '归属部门',
      component: markRaw(DeptSelect),
      modelPropName: 'modelValue',
      componentProps: {
        treeDefaultExpandAll: true,
        placeholder: '请选择归属部门',
      },
      defaultValue: userStore.userInfo?.deptId,
    },
    {
      fieldName: 'userId',
      label: '员工',
      component: markRaw(DeptUserSelect),
      modelPropName: 'modelValue',
      componentProps: {
        placeholder: '请选择员工',
        allowClear: true,
      },
      dependencies: {
        triggerFields: ['deptId'],
        componentProps: (values) => ({ deptId: values.deptId }),
        trigger(_values, form) {
          void form.setFieldValue('userId', undefined);
        },
      },
    },
  ];
}
