import type { VbenFormSchema } from '#/adapter/form';
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type {
  AiWriteRespVO,
  AiWriteSceneParams,
} from '#/api/ai/creation/write';
import type { UserSimpleRespVO } from '#/api/system/user';

import { markRaw } from 'vue';

import { DICT_TYPE } from '@vben/constants';
import {
  getDictLabel,
  getIntDictOptions,
  getStringDictOptions,
} from '@vben/hooks';

import { getSimpleUserList } from '#/api/system/user';
import { getRangePickerDefaultProps } from '#/utils';
import { formatTokenCount } from '#/views/ai/utils';
import { UserSelect } from '#/views/system/user/components';

let userList: UserSimpleRespVO[] = [];

/** 刷新列表关联数据 */
export async function refreshGridRelatedData() {
  userList = await getSimpleUserList();
}

/** 场景参数的展示，如“自动 → 英文 · 技术”；旧记录为空。后端未设置的键返回 null */
function formatSceneParams(params?: AiWriteSceneParams | null) {
  if (!params) {
    return '';
  }
  const language = (value?: number) =>
    getDictLabel(DICT_TYPE.AI_WRITE_LANGUAGE, value);
  const isSet = (value: unknown) => value !== null && value !== undefined;
  /** 开关参数：未设置时不展示 */
  const switchLabel = (
    value: boolean | null | undefined,
    onLabel: string,
    offLabel: string,
  ) => {
    if (!isSet(value)) {
      return '';
    }
    return value ? onLabel : offLabel;
  };
  return [
    params.targetLanguage
      ? `${language(params.sourceLanguage)} → ${language(params.targetLanguage)}`
      : '',
    params.domain,
    switchLabel(params.preserveFormat, '保留格式', '不保留格式'),
    params.mode,
    params.style,
    params.audience,
    switchLabel(params.emoji, '使用 emoji', '不用 emoji'),
    isSet(params.tagCount) ? `${params.tagCount} 个标签` : '',
    params.period,
    params.role,
  ]
    .filter(Boolean)
    .join(' · ');
}

/** 列表的搜索表单 */
export function useGridFormSchema(): VbenFormSchema[] {
  return [
    {
      fieldName: 'userId',
      label: '用户编号',
      component: markRaw(UserSelect),
      modelPropName: 'modelValue',
      componentProps: {
        placeholder: '请选择用户',
        allowClear: true,
      },
    },
    {
      fieldName: 'type',
      label: '写作类型',
      component: 'Select',
      componentProps: {
        allowClear: true,
        placeholder: '请选择写作类型',
        options: getIntDictOptions(DICT_TYPE.AI_WRITE_TYPE),
      },
    },
    {
      fieldName: 'platform',
      label: '平台',
      component: 'Select',
      componentProps: {
        allowClear: true,
        placeholder: '请选择平台',
        options: getStringDictOptions(DICT_TYPE.AI_PLATFORM),
      },
    },
    {
      fieldName: 'createTime',
      label: '创建时间',
      component: 'RangePicker',
      componentProps: {
        ...getRangePickerDefaultProps(),
        allowClear: true,
      },
    },
  ];
}

/** 列表的字段 */
export function useGridColumns(): VxeTableGridOptions<AiWriteRespVO>['columns'] {
  return [
    {
      field: 'id',
      title: '编号',
      minWidth: 180,
      fixed: 'left',
    },
    {
      minWidth: 180,
      title: '用户',
      field: 'userId',
      formatter: ({ cellValue }) =>
        userList.find((user) => user.id === cellValue)?.nickname ?? '',
    },
    {
      field: 'type',
      title: '写作类型',
      minWidth: 120,
      cellRender: {
        name: 'CellDict',
        props: { type: DICT_TYPE.AI_WRITE_TYPE },
      },
    },
    {
      field: 'platform',
      title: '平台',
      minWidth: 120,
      cellRender: {
        name: 'CellDict',
        props: { type: DICT_TYPE.AI_PLATFORM },
      },
    },
    {
      field: 'model',
      title: '模型',
      minWidth: 180,
    },
    {
      field: 'prompt',
      title: '生成内容提示',
      minWidth: 180,
    },
    {
      field: 'generatedContent',
      title: '生成的内容',
      minWidth: 180,
    },
    {
      field: 'originalContent',
      title: '原文',
      minWidth: 180,
    },
    {
      field: 'length',
      title: '长度',
      minWidth: 120,
      cellRender: {
        name: 'CellDict',
        props: { type: DICT_TYPE.AI_WRITE_LENGTH },
      },
    },
    {
      field: 'format',
      title: '格式',
      minWidth: 120,
      cellRender: {
        name: 'CellDict',
        props: { type: DICT_TYPE.AI_WRITE_FORMAT },
      },
    },
    {
      field: 'tone',
      title: '语气',
      minWidth: 120,
      cellRender: {
        name: 'CellDict',
        props: { type: DICT_TYPE.AI_WRITE_TONE },
      },
    },
    {
      field: 'language',
      title: '语言',
      minWidth: 120,
      cellRender: {
        name: 'CellDict',
        props: { type: DICT_TYPE.AI_WRITE_LANGUAGE },
      },
    },
    {
      field: 'sceneParams',
      title: '场景参数',
      minWidth: 180,
      formatter: ({ cellValue }) => formatSceneParams(cellValue),
    },
    {
      field: 'inputTokens',
      title: '输入 Token',
      minWidth: 100,
      formatter: ({ cellValue }) => formatTokenCount(cellValue),
    },
    {
      field: 'outputTokens',
      title: '输出 Token',
      minWidth: 100,
      formatter: ({ cellValue }) => formatTokenCount(cellValue),
    },
    {
      field: 'totalTokens',
      title: '合计 Token',
      minWidth: 100,
      formatter: ({ cellValue }) => formatTokenCount(cellValue),
    },
    {
      field: 'createTime',
      title: '创建时间',
      minWidth: 180,
      formatter: 'formatDateTime',
    },
    {
      field: 'errorMessage',
      title: '错误信息',
      minWidth: 180,
    },
    {
      title: '操作',
      width: 130,
      fixed: 'right',
      slots: { default: 'actions' },
    },
  ];
}
