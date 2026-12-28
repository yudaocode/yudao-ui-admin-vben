import type { VbenFormSchema } from '#/adapter/form';
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { CombinationActivityPageItemRespVO } from '#/api/mall/promotion/combination/combination-activity';

import { DICT_TYPE } from '@vben/constants';
import { getBoolDictOptions, getIntDictOptions } from '@vben/hooks';
import { formatFenToYuan } from '@vben/utils';

import { formatTimeRange } from '#/views/mall/utils';

/** 新增/修改的表单 */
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
      fieldName: 'name',
      label: '活动名称',
      component: 'Input',
      componentProps: {
        placeholder: '请输入活动名称',
      },
      rules: 'required',
      formItemClass: 'col-span-2',
    },
    {
      fieldName: 'startTime',
      label: '开始时间',
      component: 'DatePicker',
      componentProps: {
        placeholder: '请选择开始时间',
        type: 'datetime',
        valueFormat: 'x',
        format: 'YYYY-MM-DD HH:mm:ss',
      },
      rules: 'required',
    },
    {
      fieldName: 'endTime',
      label: '结束时间',
      component: 'DatePicker',
      componentProps: {
        placeholder: '请选择结束时间',
        type: 'datetime',
        valueFormat: 'x',
        format: 'YYYY-MM-DD HH:mm:ss',
      },
      rules: 'required',
    },
    {
      fieldName: 'userSize',
      label: '拼团人数',
      component: 'InputNumber',
      componentProps: {
        placeholder: '达到该人数即成团',
        min: 2,
        controlsPosition: 'right',
      },
      rules: 'required',
      defaultValue: 2,
    },
    {
      fieldName: 'limitDuration',
      label: '限制时长',
      component: 'InputNumber',
      componentProps: {
        placeholder: '限制时长(小时)',
        min: 0,
        controlsPosition: 'right',
      },
      rules: 'required',
      defaultValue: 24,
    },
    {
      fieldName: 'totalLimitCount',
      label: '总限购数量',
      component: 'InputNumber',
      componentProps: {
        placeholder: '请输入总限购数量',
        min: 0,
        controlsPosition: 'right',
      },
      rules: 'required',
      defaultValue: 0,
    },
    {
      fieldName: 'singleLimitCount',
      label: '单次限购数量',
      component: 'InputNumber',
      componentProps: {
        placeholder: '请输入单次限购数量',
        min: 0,
        controlsPosition: 'right',
      },
      rules: 'required',
      defaultValue: 0,
    },
    {
      fieldName: 'virtualGroup',
      label: '虚拟成团',
      component: 'RadioGroup',
      componentProps: {
        options: getBoolDictOptions(DICT_TYPE.INFRA_BOOLEAN_STRING),
      },
      rules: 'required',
      defaultValue: false,
    },
    {
      fieldName: 'spuId',
      label: '拼团商品',
      component: 'Input',
      rules: 'required',
      formItemClass: 'col-span-2',
    },
  ];
}

/** 列表的搜索表单 */
export function useGridFormSchema(): VbenFormSchema[] {
  return [
    {
      fieldName: 'name',
      label: '活动名称',
      component: 'Input',
      componentProps: {
        placeholder: '请输入活动名称',
        clearable: true,
      },
    },
    {
      fieldName: 'status',
      label: '活动状态',
      component: 'Select',
      componentProps: {
        placeholder: '请选择活动状态',
        clearable: true,
        options: getIntDictOptions(DICT_TYPE.COMMON_STATUS),
      },
    },
  ];
}

/** 列表的字段 */
export function useGridColumns(): VxeTableGridOptions<CombinationActivityPageItemRespVO>['columns'] {
  return [
    {
      field: 'id',
      title: '活动编号',
      minWidth: 80,
    },
    {
      field: 'name',
      title: '活动名称',
      minWidth: 140,
    },
    {
      field: 'activityTime',
      title: '活动时间',
      minWidth: 210,
      formatter: ({ row }) => formatTimeRange(row.startTime, row.endTime),
    },
    {
      field: 'picUrl',
      title: '商品图片',
      minWidth: 80,
      cellRender: {
        name: 'CellImage',
        props: {
          height: 40,
          width: 40,
        },
      },
    },
    {
      field: 'spuName',
      title: '商品标题',
      minWidth: 300,
    },
    {
      field: 'marketPrice',
      title: '原价',
      minWidth: 100,
      formatter: ({ cellValue }) => `¥${formatFenToYuan(cellValue)}`,
    },
    {
      field: 'combinationPrice',
      title: '拼团价',
      minWidth: 100,
      formatter: ({ row }) => {
        if (!row.products || row.products.length === 0) {
          return '';
        }
        const combinationPrice = Math.min(
          ...row.products.map((item: any) => item.combinationPrice),
        );
        return `¥${formatFenToYuan(combinationPrice)}`;
      },
    },
    {
      field: 'groupCount',
      title: '开团组数',
      minWidth: 100,
    },
    {
      field: 'groupSuccessCount',
      title: '成团组数',
      minWidth: 100,
    },
    {
      field: 'recordCount',
      title: '购买次数',
      minWidth: 100,
    },
    {
      field: 'status',
      title: '活动状态',
      minWidth: 100,
      cellRender: {
        name: 'CellDict',
        props: { type: DICT_TYPE.COMMON_STATUS },
      },
    },
    {
      field: 'createTime',
      title: '创建时间',
      minWidth: 180,
      formatter: 'formatDateTime',
    },
    {
      title: '操作',
      width: 200,
      fixed: 'right',
      slots: { default: 'actions' },
    },
  ];
}
