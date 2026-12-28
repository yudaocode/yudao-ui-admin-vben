import type { VbenFormSchema } from '#/adapter/form';
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { HrmAttendanceHolidayRespVO } from '#/api/hrm/attendance/holiday';

import { DICT_TYPE, HrmAttendanceHolidayType } from '@vben/constants';
import { getIntDictOptions } from '@vben/hooks';

import { z } from '#/adapter/form';

/** 新增/修改节假日表单 */
export function useFormSchema(): VbenFormSchema[] {
  return [
    {
      fieldName: 'id',
      component: 'Input',
      dependencies: {
        triggerFields: [''],
        show: () => false,
      },
    },
    {
      fieldName: 'date',
      label: '日期',
      component: 'DatePicker',
      rules: 'required',
      componentProps: {
        class: 'w-full',
        placeholder: '请选择日期',
        valueFormat: 'x',
      },
    },
    {
      fieldName: 'type',
      label: '日期类型',
      component: 'Select',
      rules: z.number().default(HrmAttendanceHolidayType.REST),
      componentProps: {
        options: getIntDictOptions(DICT_TYPE.HRM_ATTENDANCE_HOLIDAY_TYPE),
        placeholder: '请选择日期类型',
      },
    },
  ];
}

/** 列表的搜索表单 */
export function useGridFormSchema() {
  return [
    {
      fieldName: 'date',
      label: '日期',
      component: 'RangePicker',
      componentProps: {
        allowClear: true,
        valueFormat: 'YYYY-MM-DD',
      },
    },
    {
      fieldName: 'type',
      label: '日期类型',
      component: 'Select',
      componentProps: {
        allowClear: true,
        options: [],
        placeholder: '请选择日期类型',
      },
    },
  ];
}

/** 列表的字段 */
export function useGridColumns(): VxeTableGridOptions<HrmAttendanceHolidayRespVO>['columns'] {
  return [
    { field: 'id', title: '编号', width: 100, align: 'center' },
    {
      field: 'date',
      title: '日期',
      minWidth: 180,
      formatter: 'formatDate',
    },
    {
      field: 'type',
      title: '日期类型',
      width: 140,
      slots: { default: 'type' },
    },
    {
      field: 'createTime',
      title: '创建时间',
      width: 180,
      formatter: 'formatDateTime',
    },
    {
      title: '操作',
      width: 150,
      fixed: 'right',
      slots: { default: 'actions' },
    },
  ];
}
