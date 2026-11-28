import type { VbenFormSchema } from '#/adapter/form';
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { AiModelProviderApi } from '#/api/ai/model/provider';
import type { DescriptionItemSchema } from '#/components/description';

import { CommonStatusEnum, DICT_TYPE } from '@vben/constants';
import { getDictOptions } from '@vben/hooks';

import { z } from '#/adapter/form';

/** 请求 Header 的表单行 */
export interface ProviderHeaderRow {
  key: string;
  value: string;
}

/** 新增/修改的表单 */
export function useFormSchema(): VbenFormSchema[] {
  return [
    {
      component: 'Input',
      fieldName: 'id',
      dependencies: {
        triggerFields: [''],
        show: () => false,
      },
    },
    {
      fieldName: 'platform',
      label: '所属平台',
      component: 'Select',
      componentProps: {
        placeholder: '请选择平台',
        options: getDictOptions(DICT_TYPE.AI_PLATFORM, 'string'),
        allowClear: true,
      },
      rules: 'required',
    },
    {
      component: 'Input',
      fieldName: 'name',
      label: '模型供应商',
      rules: 'required',
      componentProps: {
        placeholder: '请输入模型供应商',
        maxlength: 50,
      },
    },
    {
      component: 'Input',
      fieldName: 'url',
      label: '接口地址',
      componentProps: {
        placeholder: '选填，自定义 API 地址，如 https://api.deepseek.com/v1',
        maxlength: 200,
      },
    },
    {
      component: 'InputPassword',
      fieldName: 'apiKey',
      label: 'API 密钥',
      // 新增必填；修改时留空表示不修改
      dependencies: {
        triggerFields: ['id'],
        rules: (values) => (values.id ? null : 'required'),
        componentProps: (values) => ({
          placeholder: values.id
            ? '留空则保持原密钥不变，也可填写 ${OPENAI_API_KEY}'
            : '明文密钥，或 ${OPENAI_API_KEY} 这样的环境变量',
          maxlength: 200,
          autocomplete: 'new-password',
        }),
      },
    },
    {
      // 请求 Header：通过 form.vue 的 #headerList 插槽渲染，提交时转换为 headers
      fieldName: 'headerList',
      label: '请求 Header',
      component: 'Input',
      defaultValue: [] as ProviderHeaderRow[],
    },
    {
      fieldName: 'status',
      label: '状态',
      component: 'RadioGroup',
      componentProps: {
        options: getDictOptions(DICT_TYPE.COMMON_STATUS, 'number'),
        buttonStyle: 'solid',
        optionType: 'button',
      },
      rules: z.number().default(CommonStatusEnum.ENABLE),
    },
    {
      fieldName: 'remark',
      label: '备注',
      component: 'Textarea',
      componentProps: {
        placeholder: '请输入备注',
        rows: 2,
        maxlength: 255,
      },
    },
  ];
}

/** 列表的搜索表单 */
export function useGridFormSchema(): VbenFormSchema[] {
  return [
    {
      fieldName: 'platform',
      label: '平台',
      component: 'Select',
      componentProps: {
        allowClear: true,
        placeholder: '请选择平台',
        options: getDictOptions(DICT_TYPE.AI_PLATFORM, 'string'),
      },
    },
    {
      fieldName: 'name',
      label: '模型供应商',
      component: 'Input',
      componentProps: {
        placeholder: '请输入模型供应商',
        allowClear: true,
      },
    },
    {
      fieldName: 'status',
      label: '状态',
      component: 'Select',
      componentProps: {
        allowClear: true,
        placeholder: '请选择状态',
        options: getDictOptions(DICT_TYPE.COMMON_STATUS, 'number'),
      },
    },
  ];
}

/** 列表的字段 */
export function useGridColumns(): VxeTableGridOptions<AiModelProviderApi.Provider>['columns'] {
  return [
    {
      field: 'id',
      title: '编号',
      minWidth: 80,
    },
    {
      field: 'name',
      title: '模型供应商',
      minWidth: 140,
    },
    {
      field: 'platform',
      title: '平台',
      cellRender: {
        name: 'CellDict',
        props: { type: DICT_TYPE.AI_PLATFORM },
      },
      minWidth: 120,
    },
    {
      field: 'url',
      title: '接口地址',
      minWidth: 220,
    },
    {
      field: 'apiKey',
      title: 'API 密钥',
      minWidth: 160,
      formatter: ({ cellValue }) => cellValue || '-',
    },
    {
      field: 'status',
      title: '状态',
      cellRender: {
        name: 'CellDict',
        props: { type: DICT_TYPE.COMMON_STATUS },
      },
      minWidth: 90,
    },
    {
      field: 'remark',
      title: '备注',
      minWidth: 140,
    },
    {
      field: 'createTime',
      title: '创建时间',
      minWidth: 180,
      formatter: 'formatDateTime',
    },
    {
      title: '操作',
      width: 260,
      fixed: 'right',
      slots: { default: 'actions' },
    },
  ];
}

/** 连通测试结果的描述项 */
export function useTestDetailSchema(
  providerName: () => string,
): DescriptionItemSchema[] {
  return [
    {
      field: 'providerName',
      label: '模型供应商',
      render: () => providerName(),
    },
    {
      field: 'connectable',
      label: '连通结论',
      render: (val) => (val ? '连接成功' : '连接失败'),
    },
    {
      field: 'httpCode',
      label: 'HTTP 状态码',
      render: (val) => (val === 0 ? '0（网络异常，未收到响应）' : (val ?? '-')),
    },
    {
      field: 'elapsedMs',
      label: '耗时',
      render: (val) => `${val} ms`,
    },
    {
      field: 'message',
      label: '测试过程',
      render: (val) => val || '-',
    },
  ];
}

/** 导入远程模型的搜索表单 */
export function useImportGridFormSchema(): VbenFormSchema[] {
  return [
    {
      fieldName: 'model',
      label: '模型标识',
      component: 'Input',
      componentProps: {
        placeholder: '请输入模型标识',
        allowClear: true,
      },
    },
  ];
}

/** 导入远程模型的字段 */
export function useImportGridColumns(): VxeTableGridOptions['columns'] {
  return [
    { type: 'checkbox', width: 55 },
    { type: 'seq', title: '序号', width: 60 },
    {
      field: 'model',
      title: '模型标识',
      align: 'left',
      minWidth: 200,
    },
    {
      field: 'imported',
      title: '状态',
      width: 110,
      formatter: ({ cellValue }) => (cellValue ? '已导入' : ''),
    },
  ];
}
