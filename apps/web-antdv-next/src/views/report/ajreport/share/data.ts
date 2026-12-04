import type { VbenFormSchema } from '#/adapter/form';
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { ReportAjShareApi } from '#/api/report/ajreport/share';

import { DICT_TYPE } from '@vben/constants';
import { getDictOptions } from '@vben/hooks';

import { z } from '#/adapter/form';

/** 创建分享的表单 */
export function useShareFormSchema(): VbenFormSchema[] {
  return [
    {
      fieldName: 'validDays',
      label: '有效期',
      component: 'Select',
      componentProps: {
        options: getDictOptions(DICT_TYPE.REPORT_AJ_SHARE_VALID_DAYS, 'number'),
        placeholder: '请选择有效期',
      },
      // 默认字典第一项
      defaultValue: getDictOptions(
        DICT_TYPE.REPORT_AJ_SHARE_VALID_DAYS,
        'number',
      )[0]?.value,
      rules: 'selectRequired',
    },
    {
      fieldName: 'passwordEnabled',
      label: '分享码',
      component: 'Switch',
      defaultValue: false,
      componentProps: {
        class: 'w-auto',
      },
    },
    {
      fieldName: 'password',
      label: '自定义',
      component: 'Input',
      componentProps: {
        maxlength: 10,
        allowClear: true,
        placeholder: '4 ~ 10 位字母或数字，区分大小写；不填则随机生成',
      },
      // 自定义分享码，同后端 AjShareCreateReqVO.password
      rules: z
        .string()
        .regex(/^[0-9a-z]{4,10}$/i, '4 ~ 10 位字母或数字')
        .optional()
        .or(z.literal('')),
      dependencies: {
        triggerFields: ['passwordEnabled'],
        show: (values) => !!values.passwordEnabled,
      },
    },
  ];
}

/** 分享列表的搜索表单 */
export function useGridFormSchema(): VbenFormSchema[] {
  return [
    {
      fieldName: 'code',
      label: '分享编码',
      component: 'Input',
      componentProps: {
        allowClear: true,
        placeholder: '请输入分享编码',
      },
    },
    {
      fieldName: 'reportCode',
      label: '报表编码',
      component: 'Input',
      componentProps: {
        allowClear: true,
        placeholder: '请输入报表编码',
      },
    },
    {
      fieldName: 'reportName',
      label: '报表名称',
      component: 'Input',
      componentProps: {
        allowClear: true,
        placeholder: '请输入报表名称',
      },
    },
    {
      fieldName: 'validDays',
      label: '有效期类型',
      component: 'Select',
      componentProps: {
        options: getDictOptions(DICT_TYPE.REPORT_AJ_SHARE_VALID_DAYS, 'number'),
        allowClear: true,
        placeholder: '请选择有效期类型',
      },
    },
  ];
}

/** 分享列表的字段 */
export function useGridColumns(): VxeTableGridOptions<ReportAjShareApi.Share>['columns'] {
  return [
    { type: 'checkbox', width: 40 },
    {
      field: 'reportCode',
      title: '报表编码',
      minWidth: 120,
      showOverflow: 'tooltip',
    },
    {
      field: 'reportName',
      title: '报表名称',
      minWidth: 120,
      showOverflow: 'tooltip',
    },
    {
      field: 'reportType',
      title: '报表类型',
      width: 110,
      cellRender: {
        name: 'CellDict',
        props: { type: DICT_TYPE.REPORT_AJ_REPORT_TYPE },
      },
    },
    {
      field: 'code',
      title: '分享编码',
      minWidth: 110,
    },
    {
      field: 'validDays',
      title: '有效期类型',
      width: 100,
      cellRender: {
        name: 'CellDict',
        props: { type: DICT_TYPE.REPORT_AJ_SHARE_VALID_DAYS },
      },
    },
    {
      field: 'expireTime',
      title: '过期时间',
      width: 170,
      formatter: 'formatDateTime',
    },
    {
      field: 'url',
      title: '分享链接',
      minWidth: 220,
      showOverflow: 'tooltip',
      slots: { default: 'url' },
    },
    {
      field: 'passwordEnabled',
      title: '分享码',
      width: 90,
      formatter: ({ cellValue }) => (cellValue ? '已设置' : '未设置'),
    },
    {
      title: '操作',
      width: 260,
      fixed: 'right',
      slots: { default: 'actions' },
    },
  ];
}
