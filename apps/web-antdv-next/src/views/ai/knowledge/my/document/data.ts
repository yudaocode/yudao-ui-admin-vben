import type { VbenFormSchema } from '#/adapter/form';
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { AiKnowledgeDocumentRespVO } from '#/api/ai/knowledge/document';

import { DICT_TYPE } from '@vben/constants';
import { getIntDictOptions } from '@vben/hooks';
import { formatFileSize, formatMsDuration } from '@vben/utils';

/** 列表的搜索表单 */
export function useGridFormSchema(): VbenFormSchema[] {
  return [
    {
      fieldName: 'name',
      label: '文件名称',
      component: 'Input',
      componentProps: {
        placeholder: '请输入文件名称',
        allowClear: true,
      },
    },
    {
      fieldName: 'processStatus',
      label: '处理状态',
      component: 'Select',
      componentProps: {
        options: getIntDictOptions(DICT_TYPE.AI_KNOWLEDGE_PROCESS_STATUS),
        placeholder: '请选择处理状态',
        allowClear: true,
      },
    },
  ];
}

/** 列表的字段 */
export function useGridColumns(): VxeTableGridOptions<AiKnowledgeDocumentRespVO>['columns'] {
  return [
    { type: 'checkbox', width: 40 },
    {
      field: 'name',
      title: '文档名称',
      minWidth: 170,
      align: 'left',
      showOverflow: 'tooltip',
    },
    {
      field: 'source',
      title: '来源',
      width: 90,
      cellRender: {
        name: 'CellDict',
        props: { type: DICT_TYPE.AI_KNOWLEDGE_DOCUMENT_SOURCE },
      },
    },
    {
      field: 'fileType',
      title: '类型',
      width: 80,
    },
    {
      field: 'fileSize',
      title: '大小',
      width: 90,
      formatter: ({ cellValue }) => formatFileSize(cellValue),
    },
    {
      field: 'pageCount',
      title: '页数',
      width: 70,
    },
    {
      field: 'chunkCount',
      title: '分段数',
      width: 80,
    },
    {
      field: 'imageCount',
      title: '图片',
      width: 120,
      slots: { default: 'imageCount' },
    },
    {
      field: 'processStatus',
      title: '处理状态',
      width: 150,
      slots: { default: 'processStatus' },
    },
    {
      field: 'processDuration',
      title: '耗时',
      width: 90,
      formatter: ({ cellValue }) => formatMsDuration(cellValue),
    },
    {
      field: 'processErrorMessage',
      title: '失败原因',
      minWidth: 160,
      align: 'left',
      showOverflow: 'tooltip',
      slots: { default: 'processErrorMessage' },
    },
    {
      field: 'createTime',
      title: '上传时间',
      width: 180,
      formatter: 'formatDateTime',
    },
    {
      title: '操作',
      width: 270,
      fixed: 'right',
      slots: { default: 'actions' },
    },
  ];
}
