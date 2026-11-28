import type { VbenFormSchema } from '#/adapter/form';
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { AiSessionApi } from '#/api/ai/session';
import type { AiSessionMessageApi } from '#/api/ai/session/message';
import type { DescriptionItemSchema } from '#/components/description';

import { h } from 'vue';

import {
  AiSessionMessageRoleEnum,
  AiSessionMessageStatusEnum,
} from '@vben/constants';
import { formatDateTime } from '@vben/utils';

import { getAgentAdminSimpleList } from '#/api/ai/agent';
import { getSimpleUserList } from '#/api/system/user';
import { formatTokenCount } from '#/views/ai/utils/format';
import { getSessionMessageText } from '#/views/ai/utils/session';

/** 列表的搜索表单 */
export function useGridFormSchema(agentId?: number): VbenFormSchema[] {
  return [
    {
      fieldName: 'agentId',
      label: 'Agent',
      component: 'ApiSelect',
      defaultValue: agentId, // 从 Agent 管理跳转时预选
      componentProps: {
        api: () => getAgentAdminSimpleList(),
        labelField: 'name',
        valueField: 'id',
        showSearch: true,
        optionFilterProp: 'label',
        allowClear: true,
        placeholder: '请选择 Agent',
      },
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
          row.modelName
            ? row.modelName
            : h('span', { class: 'text-muted-foreground' }, 'Agent 默认模型'),
      },
    },
    {
      field: 'messageCount',
      title: '消息数',
      width: 90,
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
      label: '会话编号',
    },
    {
      field: 'title',
      label: '标题',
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
      field: 'messageCount',
      label: '消息数',
    },
    {
      field: 'createTime',
      label: '创建时间',
      render: (val) => formatDateTime(val) as string,
    },
    {
      field: 'updateTime',
      label: '最近活跃',
      render: (val) => formatDateTime(val) as string,
    },
  ];
}

const MESSAGE_STATUS_LABELS: Record<number, string> = {
  [AiSessionMessageStatusEnum.GENERATING]: '生成中',
  [AiSessionMessageStatusEnum.SUCCESS]: '完成',
  [AiSessionMessageStatusEnum.FAILED]: '失败',
  [AiSessionMessageStatusEnum.STOPPED]: '已停止',
}; // 消息状态的展示文案

/** 会话消息列表的字段 */
export function useMessageGridColumns(): VxeTableGridOptions<AiSessionMessageApi.SessionMessage>['columns'] {
  return [
    {
      field: 'id',
      title: '编号',
      width: 90,
    },
    {
      field: 'role',
      title: '角色',
      width: 80,
      formatter: ({ cellValue }) =>
        cellValue === AiSessionMessageRoleEnum.USER ? '用户' : '助手',
    },
    {
      field: 'parts',
      title: '内容',
      minWidth: 300,
      align: 'left',
      showOverflow: 'tooltip',
      formatter: ({ row }) => getSessionMessageText(row),
    },
    {
      field: 'status',
      title: '状态',
      width: 90,
      formatter: ({ cellValue }) => MESSAGE_STATUS_LABELS[cellValue] ?? cellValue,
    },
    {
      field: 'model',
      title: '模型',
      minWidth: 140,
      showOverflow: 'tooltip',
    },
    {
      field: 'totalTokens',
      title: 'Token',
      width: 100,
      formatter: ({ cellValue }) => formatTokenCount(cellValue),
    },
    {
      field: 'createTime',
      title: '创建时间',
      width: 180,
      formatter: 'formatDateTime',
    },
  ];
}
