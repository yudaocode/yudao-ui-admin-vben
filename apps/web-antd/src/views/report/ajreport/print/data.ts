import type { VbenFormSchema } from '#/adapter/form';

import { AJ_PRINT_CODE_PATTERN } from '@vben/plugins/ajreport';

import { z } from '#/adapter/form';

/** 打印模板列表的搜索表单 */
export function useGridFormSchema(): VbenFormSchema[] {
  return [
    {
      fieldName: 'name',
      label: '名称',
      component: 'Input',
      componentProps: {
        allowClear: true,
        placeholder: '模板名称',
      },
    },
    {
      fieldName: 'code',
      label: '编码',
      component: 'Input',
      componentProps: {
        allowClear: true,
        placeholder: '模板编码',
      },
    },
  ];
}

/** 打印模板编码的校验 */
function printCodeRule() {
  return z
    .string()
    .min(1, '模板编码不能为空')
    .regex(AJ_PRINT_CODE_PATTERN, '只能包含字母、数字、下划线、点、短横线')
    .max(50, '长度不能超过 50');
}

/** 打印模板名称的校验 */
function printNameRule() {
  return z.string().min(1, '模板名称不能为空').max(100, '长度不能超过 100');
}

/** 打印模板的新增、编辑表单（基本信息）；版式与字段绑定在设计器里编辑 */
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
      fieldName: 'code',
      label: '模板编码',
      component: 'Input',
      componentProps: {
        placeholder: '字母、数字、下划线、点、短横线，创建后不可修改',
      },
      rules: printCodeRule(),
      dependencies: {
        triggerFields: ['id'],
        disabled: (values) => !!values.id,
      },
    },
    {
      fieldName: 'name',
      label: '模板名称',
      component: 'Input',
      componentProps: {
        placeholder: '请输入模板名称',
      },
      rules: printNameRule(),
    },
    {
      fieldName: 'remark',
      label: '备注',
      component: 'Input',
      componentProps: {
        placeholder: '请输入备注',
      },
    },
  ];
}

/** 复制打印模板的表单：版式内容同源，使用新编码、新名称 */
export function useCopyFormSchema(): VbenFormSchema[] {
  return [
    {
      fieldName: 'sourceName',
      label: '源模板',
      component: 'Input',
      componentProps: {
        bordered: false,
        readonly: true,
      },
    },
    {
      fieldName: 'code',
      label: '新编码',
      component: 'Input',
      componentProps: {
        placeholder: '字母、数字、下划线、点、短横线',
      },
      rules: printCodeRule(),
    },
    {
      fieldName: 'name',
      label: '新名称',
      component: 'Input',
      componentProps: {
        placeholder: '请输入新名称',
      },
      rules: printNameRule(),
    },
  ];
}
