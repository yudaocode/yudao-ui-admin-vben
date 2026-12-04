import type { VbenFormSchema } from '#/adapter/form';
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { AiSessionApi } from '#/api/ai1/session';
import type { AiSessionMessageApi } from '#/api/ai1/session/message';
import type { DescriptionItemSchema } from '#/components/description';

import { h } from 'vue';

import { DICT_TYPE } from '@vben/constants';
import { formatDateTime } from '@vben/utils';

import { getSandboxConfigSimpleList } from '#/api/ai1/sandbox';
import { getSimpleUserList } from '#/api/system/user';
import { useAgentFilterSchema } from '#/views/ai1/agent/data';
import {
  formatSessionMessageTokens,
  getReasoningLevelLabel,
} from '#/views/ai1/utils/format';

/** 列表搜索表单的跳转预填值 */
export interface SessionFilterDefaults {
  agentId?: number; // 从 Agent 管理跳转时预选
  sandboxConfigId?: number; // 从沙箱配置列表跳转时预填
  sandboxInstanceId?: number; // 从沙箱实例列表跳转时按实例缩小范围
}

/** 列表的搜索表单：沙箱筛选仅在有沙箱查询权限时展示 */
export function useGridFormSchema(
  defaults: SessionFilterDefaults = {},
  sandboxQueryable = false,
): VbenFormSchema[] {
  const sandboxSchema: VbenFormSchema[] = sandboxQueryable
    ? [
        {
          fieldName: 'sandboxConfigId',
          label: '沙箱配置',
          component: 'ApiSelect',
          defaultValue: defaults.sandboxConfigId,
          componentProps: {
            api: getSandboxConfigSimpleList, // 含已停用
            labelField: 'name',
            valueField: 'id',
            showSearch: true,
            optionFilterProp: 'label',
            allowClear: true,
            placeholder: '请选择沙箱配置',
          },
        },
        {
          fieldName: 'sandboxInstanceId',
          label: '沙箱实例',
          component: 'Input',
          defaultValue: defaults.sandboxInstanceId,
          componentProps: {
            allowClear: true,
            placeholder: '请输入沙箱实例编号',
          },
        },
      ]
    : [];
  return [
    {
      ...useAgentFilterSchema(),
      defaultValue: defaults.agentId,
    },
    {
      fieldName: 'title',
      label: '标题',
      component: 'Input',
      componentProps: {
        allowClear: true,
        placeholder: '请输入标题',
      },
    },
    {
      fieldName: 'userId',
      label: '用户',
      component: 'ApiSelect',
      componentProps: {
        api: getSimpleUserList,
        labelField: 'nickname',
        valueField: 'id',
        showSearch: true,
        optionFilterProp: 'label',
        allowClear: true,
        placeholder: '请选择用户',
      },
    },
    ...sandboxSchema,
  ];
}

/** 列表的字段 */
export function useGridColumns(): VxeTableGridOptions<AiSessionApi.Session>['columns'] {
  return [
    {
      field: 'id',
      title: '编号',
      width: 80,
    },
    {
      field: 'agentName',
      title: 'Agent',
      minWidth: 160,
      formatter: ({ row }) => row.agentName || row.agentId,
    },
    {
      field: 'title',
      title: '标题',
      minWidth: 220,
      align: 'left',
      showOverflow: 'tooltip',
    },
    {
      field: 'modelName',
      title: '会话模型',
      minWidth: 140,
      slots: {
        default: ({ row }) =>
          row.modelName ||
          h('span', { class: 'text-muted-foreground' }, 'Agent 默认模型'),
      },
    },
    {
      field: 'messageCount',
      title: '消息数',
      width: 90,
    },
    {
      title: '沙箱',
      minWidth: 150,
      slots: { default: 'sandbox' },
    },
    {
      field: 'userNickname',
      title: '用户',
      minWidth: 140,
      formatter: ({ row }) => row.userNickname || row.userId,
    },
    {
      field: 'createTime',
      title: '创建时间',
      width: 180,
      formatter: 'formatDateTime',
    },
    {
      field: 'updateTime',
      title: '最近活跃',
      width: 180,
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

/** 会话明细的字段 */
export function useDetailSchema(): DescriptionItemSchema[] {
  return [
    {
      field: 'id',
      label: '编号',
    },
    {
      field: 'title',
      label: '标题',
      span: 2,
    },
    {
      field: 'agentName',
      label: 'Agent',
      render: (val, data) => val || data?.agentId,
    },
    {
      field: 'userNickname',
      label: '用户',
      render: (val, data) => val || data?.userId,
    },
    {
      field: 'modelName',
      label: '会话模型',
      render: (val) => val || 'Agent 默认模型',
    },
    {
      field: 'webSearch',
      label: '联网搜索',
      render: (val) => (val ? '开启' : '关闭'),
    },
    {
      field: 'reasoningLevel',
      label: '思考档位',
      render: (val) => getReasoningLevelLabel(val) || '模型默认',
    },
    {
      field: 'messageCount',
      label: '消息数',
      render: (val) => val ?? '-',
    },
    {
      field: 'createTime',
      label: '创建时间',
      render: (val) => formatDateTime(val),
    },
    {
      field: 'updateTime',
      label: '最近活跃',
      render: (val) => formatDateTime(val),
    },
  ];
}

/** 会话消息列表的字段 */
export function useMessageGridColumns(): VxeTableGridOptions<AiSessionMessageApi.SessionMessage>['columns'] {
  return [
    {
      field: 'id',
      title: '编号',
      width: 80,
    },
    {
      field: 'role',
      title: '角色',
      width: 80,
      cellRender: {
        name: 'CellDict',
        props: { type: DICT_TYPE.AI_SESSION_MESSAGE_ROLE },
      },
    },
    {
      field: 'parts',
      title: '正文',
      minWidth: 320,
      align: 'left',
      showOverflow: false,
      slots: { default: 'content' },
    },
    {
      field: 'status',
      title: '状态',
      width: 80,
      cellRender: {
        name: 'CellDict',
        props: { type: DICT_TYPE.AI_SESSION_MESSAGE_STATUS },
      },
    },
    {
      field: 'model',
      title: '模型',
      minWidth: 120,
      showOverflow: 'tooltip',
    },
    {
      field: 'totalTokens',
      title: 'Token',
      width: 90,
      formatter: ({ cellValue }) => formatSessionMessageTokens(cellValue),
    },
    {
      field: 'createTime',
      title: '创建时间',
      width: 180,
      formatter: 'formatDateTime',
    },
  ];
}
