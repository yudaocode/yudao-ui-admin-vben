import type { VbenFormSchema } from '#/adapter/form';

import { CommonStatusEnum, DICT_TYPE } from '@vben/constants';
import { getIntDictOptions, getStringDictOptions } from '@vben/hooks';
import {
  AJ_CODE_PATTERN,
  AJ_DOCUMENT_TYPES,
  AJ_REPORT_TYPE,
} from '@vben/plugins/ajreport';

import { z } from '#/adapter/form';

import { useViewScopeFormSchema } from '../components/view-scope';

/** 各类型在卡片上的图标 */
export const DOCUMENT_TYPE_ICONS: Record<string, string> = {
  [AJ_REPORT_TYPE.EXCEL]: 'lucide:file-spreadsheet',
  [AJ_REPORT_TYPE.WORD]: 'lucide:file-text',
  [AJ_REPORT_TYPE.PDF]: 'lucide:file-type',
};

/** 类型选项：只列 Excel、Word、PDF（字典里还有大屏、打印模板） */
function getDocumentTypeOptions() {
  return getStringDictOptions(DICT_TYPE.REPORT_AJ_REPORT_TYPE).filter((dict) =>
    AJ_DOCUMENT_TYPES.includes(dict.value),
  );
}

/** 数据报表列表的搜索表单 */
export function useGridFormSchema(): VbenFormSchema[] {
  return [
    {
      fieldName: 'type',
      label: '报表类型',
      component: 'Select',
      componentProps: {
        options: getDocumentTypeOptions(),
        allowClear: true,
        placeholder: '请选择报表类型',
      },
    },
    {
      fieldName: 'name',
      label: '报表名称',
      component: 'Input',
      componentProps: {
        allowClear: true,
        placeholder: '请输入报表名称',
      },
    },
    {
      fieldName: 'code',
      label: '报表编码',
      component: 'Input',
      componentProps: {
        allowClear: true,
        placeholder: '请输入报表编码',
      },
    },
    {
      fieldName: 'author',
      label: '制作人',
      component: 'Input',
      componentProps: {
        allowClear: true,
        placeholder: '请输入制作人',
      },
    },
  ];
}

/** 数据报表（Excel、Word、PDF）的新增、编辑表单；基本信息和可见范围，设计内容在各类型设计器里 */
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
      label: '报表名称',
      component: 'Input',
      componentProps: {
        placeholder: '请输入报表名称',
      },
      rules: z.string().min(1, '请输入报表名称').max(100, '不超过100个字符'),
    },
    {
      fieldName: 'code',
      label: '报表编码',
      component: 'Input',
      componentProps: {
        placeholder: '唯一标识',
      },
      rules: z
        .string()
        .min(1, '请输入报表编码')
        .max(50, '不超过50个字符')
        .regex(AJ_CODE_PATTERN, '英文字母、数字或下划线'),
      dependencies: {
        triggerFields: ['id'],
        disabled: (values) => !!values.id,
      },
    },
    {
      fieldName: 'type',
      label: '报表类型',
      component: 'Select',
      componentProps: {
        options: getDocumentTypeOptions(),
        placeholder: '请选择报表类型',
      },
      defaultValue: AJ_REPORT_TYPE.EXCEL,
      rules: 'selectRequired',
      dependencies: {
        triggerFields: ['id'],
        disabled: (values) => !!values.id,
      },
    },
    {
      fieldName: 'author',
      label: '制作人',
      component: 'Input',
      componentProps: {
        placeholder: '请输入制作人',
      },
      rules: z.string().max(512, '不超过512个字符').optional(),
    },
    {
      fieldName: 'description',
      label: '描述',
      component: 'Textarea',
      componentProps: {
        autoSize: { minRows: 2, maxRows: 4 },
        placeholder: '请输入描述',
      },
      rules: z.string().max(255, '不超过255个字符').optional(),
    },
    {
      fieldName: 'status',
      label: '状态',
      component: 'RadioGroup',
      componentProps: {
        options: getIntDictOptions(DICT_TYPE.COMMON_STATUS),
        buttonStyle: 'solid',
        optionType: 'button',
      },
      defaultValue: CommonStatusEnum.ENABLE,
      rules: 'required',
    },
    {
      fieldName: 'picUrl',
      label: '缩略图',
      component: 'ImageUpload',
    },
    // 可见范围：放在最后
    ...useViewScopeFormSchema(),
  ];
}

/** 复制数据报表的表单：复制基本信息、可见范围和设计内容，不复制分享 */
export function useCopyFormSchema(): VbenFormSchema[] {
  return [
    {
      fieldName: 'name',
      label: '报表名称',
      component: 'Input',
      componentProps: {
        placeholder: '请输入报表名称',
      },
      rules: z.string().min(1, '请输入报表名称').max(100, '不超过100个字符'),
    },
    {
      fieldName: 'code',
      label: '报表编码',
      component: 'Input',
      componentProps: {
        placeholder: '请输入报表编码',
      },
      // 新编码默认为「原编码_copy」，可以改；不截断，超过 50 个字符时按表单规则提示
      rules: z
        .string()
        .min(1, '请输入报表编码')
        .max(50, '不超过50个字符')
        .regex(AJ_CODE_PATTERN, '英文字母、数字或下划线'),
      help: '复制基本信息、可见范围和设计内容，不复制分享',
    },
  ];
}
