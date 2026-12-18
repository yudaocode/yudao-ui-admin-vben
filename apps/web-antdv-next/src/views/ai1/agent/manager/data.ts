import type { VbenFormSchema } from '#/adapter/form';
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { AiAgentRespVO } from '#/api/ai1/agent';

import { DICT_TYPE } from '@vben/constants';
import { getIntDictOptions } from '@vben/hooks';

/** 列表的搜索表单 */
export function useGridFormSchema(): VbenFormSchema[] {
  return [
    {
      fieldName: 'name',
      label: 'Agent 名称',
      component: 'Input',
      componentProps: {
        placeholder: '请输入 Agent 名称',
        allowClear: true,
      },
    },
    {
      fieldName: 'category',
      label: '分类',
      component: 'Select',
      componentProps: {
        options: getIntDictOptions(DICT_TYPE.AI_AGENT_CATEGORY),
        placeholder: '请选择分类',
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
    {
      fieldName: 'publicStatus',
      label: '是否公开',
      component: 'Select',
      componentProps: {
        options: [
          { label: '已公开', value: true },
          { label: '未公开', value: false },
        ],
        placeholder: '请选择是否公开',
        allowClear: true,
      },
    },
  ];
}

/** 列表的字段 */
export function useGridColumns(): VxeTableGridOptions<AiAgentRespVO>['columns'] {
  return [
    {
      field: 'id',
      title: '编号',
      minWidth: 80,
    },
    {
      field: 'avatar',
      title: '头像',
      minWidth: 80,
      slots: { default: 'avatar' },
    },
    {
      field: 'name',
      title: 'Agent 名称',
      minWidth: 140,
    },
    {
      field: 'category',
      title: '分类',
      minWidth: 100,
      cellRender: {
        name: 'CellDict',
        props: { type: DICT_TYPE.AI_AGENT_CATEGORY },
      },
    },
    {
      field: 'modelName',
      title: '模型',
      minWidth: 180,
      formatter: ({ row }) =>
        [row.providerName, row.modelName].filter(Boolean).join(' / '),
    },
    {
      field: 'abilities',
      title: '能力',
      minWidth: 200,
      slots: { default: 'abilities' },
    },
    {
      field: 'userId',
      title: '创建者',
      minWidth: 100,
      slots: { default: 'creator' },
    },
    {
      field: 'publicStatus',
      title: '公开',
      minWidth: 90,
      slots: { default: 'publicStatus' },
    },
    {
      field: 'status',
      title: '状态',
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
      width: 120,
      fixed: 'right',
      slots: { default: 'actions' },
    },
  ];
}

/** Agent 已启用的能力标签 */
export function getAgentAbilities(row: AiAgentRespVO): string[] {
  const abilities: string[] = [];
  if (row.skillEnabled) {
    abilities.push('SKILL');
  }
  if (row.mcpEnabled) {
    abilities.push('MCP');
  }
  if (row.knowledgeEnabled) {
    abilities.push('知识库');
  }
  if (row.webSearchEnabled) {
    abilities.push('联网');
  }
  if (row.memoryEnabled) {
    abilities.push('记忆');
  }
  return abilities;
}
