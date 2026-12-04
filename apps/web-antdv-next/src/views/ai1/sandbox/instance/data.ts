import type { VbenFormSchema } from '#/adapter/form';
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { AiSandboxInstanceApi } from '#/api/ai1/sandbox/instance';

import { DICT_TYPE } from '@vben/constants';
import { getDictOptions } from '@vben/hooks';

import { getSandboxConfigSimpleList } from '#/api/ai1/sandbox';

/** 列表的搜索表单：沙箱配置含已停用；从配置列表「查看容器」进入时预填配置 */
export function useGridFormSchema(
  sandboxConfigId?: number,
): VbenFormSchema[] {
  return [
    {
      fieldName: 'sandboxConfigId',
      label: '沙箱配置',
      component: 'ApiSelect',
      componentProps: {
        api: getSandboxConfigSimpleList,
        labelField: 'name',
        valueField: 'id',
        allowClear: true,
        showSearch: true,
        optionFilterProp: 'label',
        placeholder: '全部配置',
      },
      defaultValue: sandboxConfigId,
    },
    {
      fieldName: 'status',
      label: '状态',
      component: 'Select',
      componentProps: {
        options: getDictOptions(DICT_TYPE.AI_SANDBOX_INSTANCE_STATUS, 'number'),
        placeholder: '全部状态',
        allowClear: true,
      },
    },
  ];
}

/** 列表的字段 */
export function useGridColumns(): VxeTableGridOptions<AiSandboxInstanceApi.SandboxInstance>['columns'] {
  return [
    {
      field: 'id',
      title: '实例编号',
      minWidth: 90,
    },
    {
      field: 'sandboxConfigId',
      title: '沙箱配置',
      minWidth: 140,
      slots: { default: 'sandboxConfig' },
    },
    {
      field: 'status',
      title: '状态',
      minWidth: 90,
      cellRender: {
        name: 'CellDict',
        props: { type: DICT_TYPE.AI_SANDBOX_INSTANCE_STATUS },
      },
    },
    {
      field: 'containerId',
      title: '容器',
      minWidth: 130,
      formatter: ({ row }) =>
        row.containerId ? row.containerId.slice(0, 12) : '-',
    },
    {
      field: 'shared',
      title: '模式',
      minWidth: 80,
      slots: { default: 'shared' },
    },
    {
      field: 'sessions',
      title: '会话',
      minWidth: 200,
      align: 'left',
      slots: { default: 'sessions' },
    },
    {
      field: 'userNickname',
      title: '用户',
      minWidth: 110,
      formatter: ({ row }) =>
        row.userNickname || (row.userId ? `用户#${row.userId}` : '-'),
    },
    {
      field: 'agentName',
      title: 'Agent',
      minWidth: 120,
      formatter: ({ row }) => row.agentName || row.agentId || '-',
    },
    {
      field: 'lastActiveTime',
      title: '最后活跃',
      minWidth: 180,
      formatter: 'formatDateTime',
    },
    {
      field: 'workspacePath',
      title: '宿主目录',
      minWidth: 200,
      align: 'left',
      slots: { default: 'workspacePath' },
    },
    {
      field: 'createTime',
      title: '创建时间',
      minWidth: 180,
      formatter: 'formatDateTime',
    },
    {
      title: '操作',
      width: 100,
      fixed: 'right',
      slots: { default: 'actions' },
    },
  ];
}
