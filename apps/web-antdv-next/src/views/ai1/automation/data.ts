import type { VbenFormSchema } from '#/adapter/form';
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type {
  AiAutomationLogRespVO,
  AiAutomationRespVO,
} from '#/api/ai1/automation';

import { markRaw } from 'vue';

import { useAccess } from '@vben/access';
import {
  AiAutomationTargetTypeEnum,
  CommonStatusEnum,
  DICT_TYPE,
} from '@vben/constants';
import { getIntDictOptions } from '@vben/hooks';
import { formatMsDuration } from '@vben/utils';

import { z } from '#/adapter/form';
import { getSimpleAgentList } from '#/api/ai1/agent';
import { getSimpleWorkflowList } from '#/api/ai1/workflow';
import { CronTab } from '#/components/cron-tab';
import { formatAutomationLogSummary } from '#/views/ai1/utils';

import { ChannelSelect } from '../channel/components';

/** 是否以 Agent 为执行对象 */
function isAgent(values?: Record<string, any>) {
  return values?.targetType === AiAutomationTargetTypeEnum.AGENT;
}

/** 工作流的触发输入：可为空，填写时必须是 JSON 对象 */
function isJsonObject(value: string) {
  try {
    const parsed = JSON.parse(value);
    return (
      parsed !== null && typeof parsed === 'object' && !Array.isArray(parsed)
    );
  } catch {
    return false;
  }
}

/** 新增/修改的表单：Agent、工作流各用一个选择字段，切换执行对象时保留各自已选的目标，提交时合成 targetId */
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
      fieldName: 'name',
      label: '任务名称',
      component: 'Input',
      componentProps: {
        placeholder: '请输入任务名称',
        maxlength: 128,
      },
      rules: 'required',
    },
    {
      fieldName: 'description',
      label: '任务描述',
      component: 'Input',
      componentProps: {
        placeholder: '请输入任务描述',
        maxlength: 512,
      },
    },
    {
      fieldName: 'targetType',
      label: '执行对象',
      component: 'RadioGroup',
      componentProps: {
        options: getIntDictOptions(DICT_TYPE.AI_AUTOMATION_TARGET_TYPE),
      },
      rules: z.number().default(AiAutomationTargetTypeEnum.AGENT),
    },
    {
      fieldName: 'agentId',
      label: 'Agent',
      component: 'ApiSelect',
      componentProps: {
        api: getSimpleAgentList,
        labelField: 'name',
        valueField: 'id',
        showSearch: true,
        optionFilterProp: 'label',
        placeholder: '请选择 Agent',
      },
      dependencies: {
        triggerFields: ['targetType'],
        show: isAgent,
      },
      rules: 'selectRequired',
    },
    {
      fieldName: 'workflowId',
      label: '工作流',
      component: 'ApiSelect',
      componentProps: {
        api: getSimpleWorkflowList,
        labelField: 'name',
        valueField: 'id',
        showSearch: true,
        optionFilterProp: 'label',
        placeholder: '请选择工作流',
      },
      dependencies: {
        triggerFields: ['targetType'],
        show: (values) => !isAgent(values),
      },
      rules: 'selectRequired',
    },
    {
      fieldName: 'inputPayload',
      label: '输入内容',
      component: 'TextArea',
      dependencies: {
        triggerFields: ['targetType'],
        componentProps: (values) => ({
          rows: 4,
          maxlength: 10_000,
          placeholder: isAgent(values)
            ? '请输入每次执行时发送给 Agent 的消息'
            : '请输入开始节点的参数，JSON 对象，例如：{"city": "杭州"}',
        }),
        // Agent 必填；工作流可为空，填写时必须是 JSON 对象
        rules: (values) =>
          isAgent(values)
            ? z
                .string({ message: 'Agent 的触发输入不能为空' })
                .refine((value) => value.trim().length > 0, {
                  message: 'Agent 的触发输入不能为空',
                })
            : z
                .string()
                .optional()
                .refine((value) => !value?.trim() || isJsonObject(value), {
                  message: '工作流的触发输入必须是 JSON 对象',
                }),
      },
    },
    {
      fieldName: 'cronExpression',
      label: 'CRON 表达式',
      component: markRaw(CronTab),
      componentProps: {
        placeholder: '请输入 CRON 表达式',
      },
      defaultValue: '0 0 9 * * ?',
      rules: 'required',
    },
    {
      fieldName: 'notifyChannelId',
      label: '推送渠道',
      component: markRaw(ChannelSelect),
      componentProps: {
        placeholder: '请选择推送渠道，不选时不推送',
        allowClear: true,
      },
    },
    {
      fieldName: 'status',
      label: '状态',
      component: 'RadioGroup',
      componentProps: {
        options: getIntDictOptions(DICT_TYPE.AI_AUTOMATION_STATUS),
        buttonStyle: 'solid',
        optionType: 'button',
      },
      rules: z.number().default(CommonStatusEnum.ENABLE),
    },
  ];
}

/** 列表的搜索表单 */
export function useGridFormSchema(): VbenFormSchema[] {
  return [
    {
      fieldName: 'name',
      label: '任务名称',
      component: 'Input',
      componentProps: {
        placeholder: '请输入任务名称',
        allowClear: true,
      },
    },
    {
      fieldName: 'targetType',
      label: '执行对象',
      component: 'Select',
      componentProps: {
        options: getIntDictOptions(DICT_TYPE.AI_AUTOMATION_TARGET_TYPE),
        placeholder: '请选择执行对象',
        allowClear: true,
      },
    },
    {
      fieldName: 'status',
      label: '状态',
      component: 'Select',
      componentProps: {
        options: getIntDictOptions(DICT_TYPE.AI_AUTOMATION_STATUS),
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
    row: AiAutomationRespVO,
  ) => PromiseLike<boolean | undefined>,
): VxeTableGridOptions<AiAutomationRespVO>['columns'] {
  const { hasAccessByCodes } = useAccess();
  return [
    {
      field: 'id',
      title: '任务编号',
      minWidth: 100,
    },
    {
      field: 'name',
      title: '任务名称',
      minWidth: 160,
    },
    {
      field: 'targetType',
      title: '执行对象',
      minWidth: 100,
      cellRender: {
        name: 'CellDict',
        props: { type: DICT_TYPE.AI_AUTOMATION_TARGET_TYPE },
      },
    },
    {
      field: 'targetName',
      title: '对象名称',
      minWidth: 140,
    },
    {
      field: 'cronExpression',
      title: 'CRON 表达式',
      minWidth: 140,
    },
    {
      field: 'notifyChannelName',
      title: '推送渠道',
      minWidth: 120,
    },
    {
      field: 'lastExecuteTime',
      title: '最近执行时间',
      minWidth: 180,
      formatter: 'formatDateTime',
    },
    {
      field: 'lastExecuteStatus',
      title: '最近执行状态',
      minWidth: 110,
      cellRender: {
        name: 'CellDict',
        props: { type: DICT_TYPE.AI_AUTOMATION_LOG_STATUS },
      },
    },
    {
      field: 'status',
      title: '状态',
      minWidth: 90,
      cellRender: {
        attrs: { beforeChange: onStatusChange },
        name: 'CellSwitch',
        props: {
          disabled: !hasAccessByCodes(['ai1:automation:update']),
          checkedValue: CommonStatusEnum.ENABLE,
          unCheckedValue: CommonStatusEnum.DISABLE,
        },
      },
    },
    {
      title: '操作',
      width: 220,
      fixed: 'right',
      slots: { default: 'actions' },
    },
  ];
}

/** 执行日志的搜索表单 */
export function useLogGridFormSchema(): VbenFormSchema[] {
  return [
    {
      fieldName: 'status',
      label: '执行状态',
      component: 'Select',
      componentProps: {
        options: getIntDictOptions(DICT_TYPE.AI_AUTOMATION_LOG_STATUS),
        placeholder: '请选择执行状态',
        allowClear: true,
      },
    },
    {
      fieldName: 'triggerMode',
      label: '触发方式',
      component: 'Select',
      componentProps: {
        options: getIntDictOptions(DICT_TYPE.AI_AUTOMATION_TRIGGER_MODE),
        placeholder: '请选择触发方式',
        allowClear: true,
      },
    },
  ];
}

/** 执行日志的字段 */
export function useLogGridColumns(): VxeTableGridOptions<AiAutomationLogRespVO>['columns'] {
  return [
    {
      field: 'id',
      title: '日志编号',
      minWidth: 100,
    },
    {
      field: 'triggerMode',
      title: '触发方式',
      minWidth: 100,
      cellRender: {
        name: 'CellDict',
        props: { type: DICT_TYPE.AI_AUTOMATION_TRIGGER_MODE },
      },
    },
    {
      field: 'status',
      title: '执行状态',
      minWidth: 100,
      cellRender: {
        name: 'CellDict',
        props: { type: DICT_TYPE.AI_AUTOMATION_LOG_STATUS },
      },
    },
    {
      field: 'startTime',
      title: '开始时间',
      minWidth: 180,
      formatter: 'formatDateTime',
    },
    {
      field: 'durationMs',
      title: '执行时长',
      minWidth: 100,
      formatter: ({ cellValue }) => formatMsDuration(cellValue),
    },
    {
      field: 'outputSummary',
      title: '结果摘要',
      minWidth: 240,
      showOverflow: 'tooltip',
      formatter: ({ row }) => formatAutomationLogSummary(row),
    },
    {
      title: '操作',
      width: 100,
      fixed: 'right',
      slots: { default: 'actions' },
    },
  ];
}
