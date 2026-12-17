import type { VbenFormSchema } from '#/adapter/form';
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { AiSensitiveWordConfigRespVO } from '#/api/ai1/safety';

import { useAccess } from '@vben/access';
import {
  AiSensitiveWordActionEnum,
  CommonStatusEnum,
  DICT_TYPE,
} from '@vben/constants';
import { getIntDictOptions } from '@vben/hooks';

import { z } from '#/adapter/form';

export const WORD_MAX_COUNT = 5000; // 敏感词的数量上限
const WORD_MAX_LENGTH = 64; // 单个敏感词的最大长度

/** 获得命中动作的说明 */
function getActionTip(action?: number) {
  switch (action) {
    case AiSensitiveWordActionEnum.BLOCK: {
      return '用户的提问命中时拒绝发送；同时通过系统指令要求模型拒答相关话题';
    }
    case AiSensitiveWordActionEnum.REPLACE: {
      return '用户的提问里命中的词替换成替换文本后再发送；同时通过系统指令要求模型回复时用替换文本代替';
    }
    default: {
      return '只记录日志，照常发送';
    }
  }
}

/** 新增/修改的表单：getAction 返回当前命中动作，用于切换动作说明 */
export function useFormSchema(
  getAction: () => number | undefined,
): VbenFormSchema[] {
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
      component: 'Input',
      fieldName: 'name',
      label: '配置名称',
      rules: z
        .string({ message: '配置名称不能为空' })
        .trim()
        .min(1, { message: '配置名称不能为空' }),
      componentProps: {
        placeholder: '请输入配置名称',
        maxlength: 100,
        showCount: true,
      },
    },
    {
      component: 'Select',
      fieldName: 'category',
      label: '分类',
      rules: 'selectRequired',
      componentProps: {
        options: getIntDictOptions(DICT_TYPE.AI_SENSITIVE_WORD_CATEGORY),
        placeholder: '请选择分类',
      },
    },
    {
      component: 'Textarea',
      fieldName: 'description',
      label: '描述',
      componentProps: {
        rows: 2,
        placeholder: '请输入描述',
        maxlength: 512,
        showCount: true,
      },
    },
    {
      // 敏感词：通过 form.vue 的 #words 插槽渲染，支持粘贴多行
      component: 'Input',
      fieldName: 'words',
      label: '敏感词',
      defaultValue: [],
      rules: z
        .array(
          z
            .string()
            .trim()
            .min(1, {
              message: `敏感词不能为空，每个不超过 ${WORD_MAX_LENGTH} 个字符`,
            })
            .max(WORD_MAX_LENGTH, {
              message: `敏感词不能为空，每个不超过 ${WORD_MAX_LENGTH} 个字符`,
            }),
        )
        .min(1, { message: '敏感词不能为空' })
        .max(WORD_MAX_COUNT, {
          message: `敏感词不能超过 ${WORD_MAX_COUNT} 个`,
        }),
    },
    {
      component: 'RadioGroup',
      fieldName: 'action',
      label: '命中动作',
      rules: z.number().default(AiSensitiveWordActionEnum.BLOCK),
      description: () => getActionTip(getAction()),
      componentProps: {
        options: getIntDictOptions(DICT_TYPE.AI_SENSITIVE_WORD_ACTION),
      },
    },
    {
      component: 'Input',
      fieldName: 'replacement',
      label: '替换文本',
      defaultValue: '***',
      rules: z
        .string({ message: '替换文本不能为空' })
        .trim()
        .min(1, { message: '替换文本不能为空' }),
      componentProps: {
        placeholder: '请输入替换文本',
        maxlength: 64,
      },
      dependencies: {
        triggerFields: ['action'],
        if: (values) => values.action === AiSensitiveWordActionEnum.REPLACE,
      },
    },
    {
      component: 'RadioGroup',
      fieldName: 'status',
      label: '状态',
      rules: z.number().default(CommonStatusEnum.ENABLE),
      componentProps: {
        options: getIntDictOptions(DICT_TYPE.COMMON_STATUS),
        buttonStyle: 'solid',
        optionType: 'button',
      },
    },
  ];
}

/** 列表的搜索表单 */
export function useGridFormSchema(): VbenFormSchema[] {
  return [
    {
      fieldName: 'name',
      label: '配置名称',
      component: 'Input',
      componentProps: {
        placeholder: '请输入配置名称',
        allowClear: true,
      },
    },
    {
      fieldName: 'category',
      label: '分类',
      component: 'Select',
      componentProps: {
        allowClear: true,
        options: getIntDictOptions(DICT_TYPE.AI_SENSITIVE_WORD_CATEGORY),
        placeholder: '请选择分类',
      },
    },
    {
      fieldName: 'status',
      label: '状态',
      component: 'Select',
      componentProps: {
        allowClear: true,
        options: getIntDictOptions(DICT_TYPE.COMMON_STATUS),
        placeholder: '请选择状态',
      },
    },
  ];
}

/** 列表的字段 */
export function useGridColumns(
  onStatusChange?: (
    newStatus: number,
    row: AiSensitiveWordConfigRespVO,
  ) => PromiseLike<boolean | undefined>,
): VxeTableGridOptions<AiSensitiveWordConfigRespVO>['columns'] {
  const { hasAccessByCodes } = useAccess();
  return [
    {
      field: 'name',
      title: '配置名称',
      minWidth: 200,
      align: 'left',
      slots: { default: 'name' },
    },
    {
      field: 'category',
      title: '分类',
      minWidth: 120,
      cellRender: {
        name: 'CellDict',
        props: { type: DICT_TYPE.AI_SENSITIVE_WORD_CATEGORY },
      },
    },
    {
      field: 'words',
      title: '词条数',
      width: 90,
      formatter: ({ row }) => String(row.words?.length ?? 0),
    },
    {
      field: 'action',
      title: '命中动作',
      width: 100,
      cellRender: {
        name: 'CellDict',
        props: { type: DICT_TYPE.AI_SENSITIVE_WORD_ACTION },
      },
    },
    {
      field: 'replacement',
      title: '替换文本',
      minWidth: 120,
      formatter: ({ row }) =>
        row.action === AiSensitiveWordActionEnum.REPLACE
          ? (row.replacement ?? '')
          : '-',
    },
    {
      field: 'status',
      title: '状态',
      width: 90,
      cellRender: {
        attrs: { beforeChange: onStatusChange },
        name: 'CellSwitch',
        props: {
          disabled: !hasAccessByCodes(['ai1:sensitive-word-config:update']),
          checkedValue: CommonStatusEnum.ENABLE,
          unCheckedValue: CommonStatusEnum.DISABLE,
        },
      },
    },
    {
      field: 'updateTime',
      title: '更新时间',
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
