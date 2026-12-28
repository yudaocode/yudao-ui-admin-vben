import type { VbenFormSchema } from '#/adapter/form';
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { AiKnowledgeChunkRespVO } from '#/api/ai/knowledge/chunk';

import { CommonStatusEnum, DICT_TYPE } from '@vben/constants';
import { getIntDictOptions } from '@vben/hooks';

/** 列表的搜索表单 */
export function useGridFormSchema(): VbenFormSchema[] {
  return [
    {
      fieldName: 'id',
      label: '分段编号',
      component: 'InputNumber',
      componentProps: {
        placeholder: '请输入分段编号',
        min: 1,
        precision: 0,
        controls: false,
      },
    },
    {
      fieldName: 'content',
      label: '分段内容',
      component: 'Input',
      componentProps: {
        placeholder: '请输入分段内容关键字',
        allowClear: true,
      },
    },
    {
      fieldName: 'status',
      label: '状态',
      component: 'Select',
      componentProps: {
        options: getIntDictOptions(DICT_TYPE.COMMON_STATUS),
        placeholder: '请选择状态',
        allowClear: true,
      },
    },
  ];
}

/** 列表的字段 */
export function useGridColumns(
  onStatusChange?: (
    newStatus: number,
    row: AiKnowledgeChunkRespVO,
  ) => PromiseLike<boolean | undefined>,
): VxeTableGridOptions<AiKnowledgeChunkRespVO>['columns'] {
  return [
    {
      field: 'sort',
      title: '文档内序号',
      width: 100,
      formatter: ({ cellValue }) =>
        cellValue === null || cellValue === undefined ? '-' : `#${cellValue}`,
    },
    {
      field: 'source',
      title: '来源',
      width: 100,
      cellRender: {
        name: 'CellDict',
        props: { type: DICT_TYPE.AI_KNOWLEDGE_CHUNK_SOURCE },
      },
    },
    {
      field: 'content',
      title: '分段内容',
      minWidth: 320,
      align: 'left',
      showOverflow: 'tooltip',
    },
    {
      field: 'tokens',
      title: 'Tokens',
      width: 90,
    },
    {
      field: 'retrievalCount',
      title: '召回次数',
      width: 90,
    },
    {
      field: 'status',
      title: '启用',
      width: 90,
      cellRender: {
        attrs: { beforeChange: onStatusChange },
        name: 'CellSwitch',
        props: {
          checkedValue: CommonStatusEnum.ENABLE,
          unCheckedValue: CommonStatusEnum.DISABLE,
        },
      },
    },
    {
      title: '操作',
      width: 200,
      fixed: 'right',
      slots: { default: 'actions' },
    },
  ];
}
