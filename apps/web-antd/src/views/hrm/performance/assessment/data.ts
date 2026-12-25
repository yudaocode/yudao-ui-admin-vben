import type { VbenFormSchema } from '#/adapter/form';
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type {
  HrmPerformanceArchiveEmployeeRespVO,
  HrmPerformanceAssessmentRespVO,
} from '#/api/hrm/performance/assessment';

import { markRaw } from 'vue';

import { DICT_TYPE } from '@vben/constants';

import { PerformanceArchivePlanSelect } from '#/views/hrm/performance/plan/components';

/** 档案员工列表搜索 */
export function useArchiveGridFormSchema(): VbenFormSchema[] {
  return [
    {
      fieldName: 'search',
      label: '员工',
      component: 'Input',
      componentProps: {
        placeholder: '请输入员工姓名或工号',
        allowClear: true,
      },
    },
  ];
}

/** 档案员工列表列 */
export function useArchiveGridColumns(): VxeTableGridOptions<HrmPerformanceArchiveEmployeeRespVO>['columns'] {
  return [
    { type: 'checkbox', width: 40 },
    {
      field: 'employeeName',
      title: '员工姓名',
      minWidth: 130,
      fixed: 'left',
      slots: { default: 'employeeName' },
    },
    { field: 'jobNumber', title: '工号', minWidth: 120 },
    { field: 'deptName', title: '部门', minWidth: 120 },
    { field: 'postName', title: '职位', minWidth: 130 },
    { field: 'mobile', title: '手机号', width: 130 },
    {
      field: 'employeeStatus',
      title: '员工状态',
      width: 100,
      align: 'center',
      cellRender: {
        name: 'CellDict',
        props: { type: DICT_TYPE.HRM_EMPLOYEE_STATUS },
      },
    },
    { field: 'latestPlanName', title: '最近考核计划', minWidth: 180 },
    {
      field: 'latestScore',
      title: '最近绩效评分',
      width: 120,
      align: 'center',
    },
    {
      field: 'latestResultLevel',
      title: '最近绩效等级',
      width: 120,
      align: 'center',
    },
    {
      field: 'assessmentCount',
      title: '考核次数',
      width: 100,
      align: 'center',
    },
  ];
}

/** 员工历史考核列表列 */
export function useEmployeeArchiveGridColumns(): VxeTableGridOptions<HrmPerformanceAssessmentRespVO>['columns'] {
  return [
    { type: 'checkbox', width: 40 },
    {
      field: 'name',
      title: '方案名称',
      minWidth: 180,
      slots: { default: 'planName' },
    },
    { field: 'cycle', title: '考核周期', width: 120 },
    {
      field: 'status',
      title: '状态',
      width: 100,
      align: 'center',
      formatter: () => '已归档',
    },
    { field: 'score', title: '评分', width: 100, align: 'center' },
    { field: 'resultLevel', title: '结果', width: 100, align: 'center' },
    {
      title: '操作',
      width: 100,
      fixed: 'right',
      slots: { default: 'actions' },
    },
  ];
}

/** 员工历史筛选 */
export function useEmployeeArchiveFormSchema(): VbenFormSchema[] {
  return [
    {
      fieldName: 'planId',
      label: '考核计划',
      component: markRaw(PerformanceArchivePlanSelect),
      modelPropName: 'modelValue',
      componentProps: {
        placeholder: '请选择考核计划',
        allowClear: true,
      },
    },
  ];
}

/** 考核评分明细列 */
export function useScoreGridColumns(): VxeTableGridOptions['columns'] {
  return [
    { field: 'dimensionName', minWidth: 120, title: '维度' },
    { field: 'quotaName', minWidth: 140, title: '指标' },
    { field: 'description', minWidth: 180, title: '指标说明' },
    { field: 'standard', minWidth: 180, title: '考核标准' },
    { field: 'targetValue', minWidth: 150, title: '目标值' },
    { field: 'actualValue', minWidth: 150, title: '实际值' },
    {
      align: 'center',
      field: 'weight',
      slots: { default: 'weight' },
      title: '权重',
      width: 90,
    },
    { field: 'raterName', minWidth: 110, title: '评分人' },
    { align: 'center', field: 'score', title: '评分', width: 90 },
    { field: 'comment', minWidth: 180, title: '评语' },
  ];
}
