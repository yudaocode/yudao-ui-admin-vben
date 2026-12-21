import type { VbenFormSchema } from '#/adapter/form';
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { AiKnowledgeRespVO } from '#/api/ai/knowledge';

import { DICT_TYPE } from '@vben/constants';
import { getIntDictOptions } from '@vben/hooks';

/** 列表的搜索表单 */
export function useGridFormSchema(): VbenFormSchema[] {
  return [
    {
      fieldName: 'name',
      label: '知识库名称',
      component: 'Input',
      componentProps: {
        placeholder: '请输入知识库名称',
        allowClear: true,
      },
    },
    {
      fieldName: 'status',
      label: '状态',
      component: 'Select',
      componentProps: {
        options: getIntDictOptions(DICT_TYPE.COMMON_STATUS),
        placeholder: '请选择是否启用',
        allowClear: true,
      },
    },
  ];
}

/** 列表的字段 */
export function useGridColumns(): VxeTableGridOptions<AiKnowledgeRespVO>['columns'] {
  return [
    {
      field: 'id',
      title: '编号',
      width: 80,
    },
    {
      field: 'name',
      title: '知识库',
      minWidth: 200,
      align: 'left',
      slots: { default: 'name' },
    },
    {
      field: 'retrievalMode',
      title: '检索方式',
      width: 100,
      cellRender: {
        name: 'CellDict',
        props: { type: DICT_TYPE.AI_KNOWLEDGE_RETRIEVAL_MODE },
      },
    },
    {
      field: 'searchIndexStatus',
      title: '全文索引',
      width: 100,
      slots: { default: 'searchIndexStatus' },
    },
    {
      field: 'documentCount',
      title: '文档数',
      width: 80,
    },
    {
      field: 'agentCount',
      title: '引用 Agent',
      width: 100,
      formatter: ({ cellValue }) => cellValue ?? 0,
    },
    {
      field: 'embeddingModelName',
      title: '向量模型',
      minWidth: 220,
    },
    {
      field: 'status',
      title: '状态',
      width: 80,
      cellRender: {
        name: 'CellDict',
        props: { type: DICT_TYPE.COMMON_STATUS },
      },
    },
    {
      field: 'createTime',
      title: '创建时间',
      width: 180,
      formatter: 'formatDateTime',
    },
    {
      title: '操作',
      width: 300,
      fixed: 'right',
      slots: { default: 'actions' },
    },
  ];
}
