import type { VbenFormSchema } from '#/adapter/form';
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { AiMemoryApi } from '#/api/ai/memory';
import type { DescriptionItemSchema } from '#/components/description';

import { formatDateTime } from '@vben/utils';

import { z } from '#/adapter/form';
import { getAgentAdminSimpleList } from '#/api/ai/agent';
import { getSimpleUserList } from '#/api/system/user';

export const MEMORY_CONTENT_MAX_LENGTH = 2000; // 记忆内容的最大长度

/** 修改的表单 */
export function useFormSchema(): VbenFormSchema[] {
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
      fieldName: 'content',
      label: '记忆内容',
      component: 'TextArea',
      componentProps: {
        rows: 20,
        maxlength: MEMORY_CONTENT_MAX_LENGTH,
        showCount: true,
        placeholder: '请输入记忆内容',
      },
      rules: z
        .string()
        .min(1, '记忆内容不能为空')
        .max(
          MEMORY_CONTENT_MAX_LENGTH,
          `记忆内容不能超过 ${MEMORY_CONTENT_MAX_LENGTH} 个字符`,
        ),
    },
  ];
}

/** 列表的搜索表单 */
export function useGridFormSchema(): VbenFormSchema[] {
  return [
    {
      fieldName: 'agentId',
      label: 'Agent',
      component: 'ApiSelect',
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
export function useGridColumns(): VxeTableGridOptions<AiMemoryApi.Memory>['columns'] {
  return [
    { type: 'checkbox', width: 40 },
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
      field: 'userNickname',
      title: '用户',
      minWidth: 140,
      formatter: ({ row }) => row.userNickname || row.userId,
    },
    {
      field: 'lastMessageId',
      title: '已归档消息编号',
      width: 140,
    },
    {
      field: 'updateTime',
      title: '更新时间',
      width: 180,
      formatter: 'formatDateTime',
    },
    {
      title: '操作',
      width: 220,
      fixed: 'right',
      slots: { default: 'actions' },
    },
  ];
}

/** 详情的字段 */
export function useDetailSchema(): DescriptionItemSchema[] {
  return [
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
      field: 'lastMessageId',
      label: '已归档消息编号',
    },
    {
      field: 'updateTime',
      label: '更新时间',
      render: (val) => formatDateTime(val) as string,
    },
  ];
}
