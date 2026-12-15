import type { VbenFormSchema } from '#/adapter/form';
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { AiUsageDetailRespVO } from '#/api/ai1/usage';

import { AiModelTypeEnum, AiUsageDimensionEnum } from '@vben/constants';
import { formatMsDuration } from '@vben/utils';

import dayjs from 'dayjs';

import { getSimpleModelList } from '#/api/ai1/model';
import { getSimpleUserList } from '#/api/system/user';
import { getRangePickerDefaultProps } from '#/utils';
import { useAgentFilterSchema } from '#/views/ai1/agent/data';
import { formatUsageCount, formatUsageTokens } from '#/views/ai1/utils';

/** 默认时间范围：近 7 天（含今天） */
export function getDefaultUsageTimes(): [string, string] {
  return [
    dayjs().subtract(6, 'day').startOf('day').format('YYYY-MM-DD HH:mm:ss'),
    dayjs().endOf('day').format('YYYY-MM-DD HH:mm:ss'),
  ];
}

/** 搜索表单配置 */
export function useUsageFormSchema(): VbenFormSchema[] {
  return [
    {
      fieldName: 'beginTime',
      label: '时间范围',
      component: 'RangePicker',
      defaultValue: getDefaultUsageTimes(),
      componentProps: {
        ...getRangePickerDefaultProps(),
        allowClear: true,
      },
    },
    useAgentFilterSchema(),
    {
      fieldName: 'modelId',
      label: '模型',
      component: 'ApiSelect',
      componentProps: {
        api: () => getSimpleModelList(AiModelTypeEnum.CHAT),
        labelField: 'name',
        valueField: 'id',
        showSearch: true,
        optionFilterProp: 'label',
        allowClear: true,
        placeholder: '请选择模型',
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

/** 明细表格列配置 */
export function useDetailColumns(
  dimension: string,
): VxeTableGridOptions<AiUsageDetailRespVO>['columns'] {
  let dimensionColumn: NonNullable<
    VxeTableGridOptions<AiUsageDetailRespVO>['columns']
  >[number];
  switch (dimension) {
    case AiUsageDimensionEnum.AGENT: {
      dimensionColumn = {
        field: 'agentId',
        title: 'Agent',
        minWidth: 160,
        formatter: ({ row }) => row.agentName || `Agent#${row.agentId}`,
      };
      break;
    }
    case AiUsageDimensionEnum.MODEL: {
      dimensionColumn = {
        field: 'modelId',
        title: '模型',
        minWidth: 160,
        formatter: ({ row }) => row.modelName || `模型#${row.modelId}`,
      };
      break;
    }
    case AiUsageDimensionEnum.USER: {
      dimensionColumn = {
        field: 'userId',
        title: '用户',
        minWidth: 160,
        formatter: ({ row }) => row.userNickname || `用户#${row.userId}`,
      };
      break;
    }
    default: {
      dimensionColumn = {
        field: 'date',
        title: '日期',
        minWidth: 140,
      };
      break;
    }
  }

  return [
    dimensionColumn,
    {
      field: 'sessionCount',
      title: '会话',
      minWidth: 80,
      formatter: ({ cellValue }) => formatUsageCount(cellValue),
    },
    {
      field: 'messageCount',
      title: '消息',
      minWidth: 80,
      formatter: ({ cellValue }) => formatUsageCount(cellValue),
    },
    {
      field: 'requestCount',
      title: '请求',
      minWidth: 80,
      formatter: ({ cellValue }) => formatUsageCount(cellValue),
    },
    {
      field: 'failCount',
      title: '失败',
      minWidth: 80,
      formatter: ({ cellValue }) => formatUsageCount(cellValue),
    },
    {
      field: 'inputTokens',
      title: '输入 Token',
      minWidth: 100,
      formatter: ({ cellValue }) => formatUsageTokens(cellValue),
    },
    {
      field: 'outputTokens',
      title: '输出 Token',
      minWidth: 100,
      formatter: ({ cellValue }) => formatUsageTokens(cellValue),
    },
    {
      field: 'totalTokens',
      title: '总 Token',
      minWidth: 100,
      formatter: ({ cellValue }) => formatUsageTokens(cellValue),
    },
    {
      field: 'cacheHitRate',
      title: '缓存命中率',
      minWidth: 120,
      slots: { default: 'cacheHitRate' },
    },
    {
      field: 'avgDuration',
      title: '成功平均响应',
      minWidth: 120,
      formatter: ({ cellValue }) => formatMsDuration(cellValue),
    },
    {
      field: 'lastUsedTime',
      title: '最近使用',
      minWidth: 180,
      formatter: 'formatDateTime',
    },
  ];
}
