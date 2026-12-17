import type { VbenFormSchema } from '#/adapter/form';
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { AiHookRespVO } from '#/api/ai1/hook';

import { h } from 'vue';

import { useAccess } from '@vben/access';
import {
  AI_HOOK_SCRIPT_TYPES,
  AiScriptTypeEnum,
  CommonStatusEnum,
  DICT_TYPE,
} from '@vben/constants';
import { getIntDictOptions } from '@vben/hooks';

import { ElButton } from 'element-plus';

import { z } from '#/adapter/form';

const SCRIPT_MAX_LENGTH = 20_000; // 脚本代码的最大长度

/** 获得 Hook 支持的脚本类型选项：BEAN 为内置，GROOVY 为自定义 */
export function getHookScriptTypeOptions() {
  return getIntDictOptions(DICT_TYPE.AI_SCRIPT_TYPE).filter((dict) =>
    AI_HOOK_SCRIPT_TYPES.includes(dict.value),
  );
}

/** 新增/修改的表单：onFillExample 为「填入示例」的回调 */
export function useFormSchema(onFillExample: () => void): VbenFormSchema[] {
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
      component: 'Input',
      fieldName: 'name',
      label: 'Hook 名称',
      rules: 'required',
      formItemClass: 'col-span-1',
      componentProps: {
        placeholder: '请输入 Hook 名称',
        maxlength: 100,
        showWordLimit: true,
      },
    },
    {
      component: 'RadioGroup',
      fieldName: 'status',
      label: '状态',
      rules: z.number().default(CommonStatusEnum.ENABLE),
      formItemClass: 'col-span-1',
      componentProps: {
        options: getIntDictOptions(DICT_TYPE.COMMON_STATUS),
      },
    },
    {
      component: 'Textarea',
      fieldName: 'description',
      label: '说明',
      componentProps: {
        rows: 2,
        placeholder: '请输入说明',
        maxlength: 512,
        showWordLimit: true,
      },
    },
    {
      component: 'RadioGroup',
      fieldName: 'type',
      label: '脚本类型',
      rules: z.number().default(AiScriptTypeEnum.GROOVY),
      description:
        'Spring Bean 为内置 Hook，由系统同步、只读；这里只能编写 Groovy 脚本',
      componentProps: {
        options: getHookScriptTypeOptions().map((dict) => ({
          ...dict,
          disabled: dict.value === AiScriptTypeEnum.BEAN,
        })),
      },
    },
    {
      component: 'Textarea',
      fieldName: 'scriptCode',
      label: '脚本代码',
      rules: z
        .string({ message: '脚本代码不能为空' })
        .min(1, { message: '脚本代码不能为空' })
        .max(SCRIPT_MAX_LENGTH, {
          message: `脚本代码长度不能超过 ${SCRIPT_MAX_LENGTH} 个字符`,
        }),
      description: () =>
        h('span', [
          '一个实现 AiAgentHook 接口的 Groovy 类，按需重写 beforeModel、afterModel、beforeTool、afterTool。脚本与后端同进程执行、没有隔离，保存时预编译；需要平台开启 yudao.ai1.custom-tool.groovy-enabled。',
          h(
            ElButton,
            {
              link: true,
              type: 'primary',
              size: 'small',
              class: 'ml-1',
              onClick: onFillExample,
            },
            () => '填入示例',
          ),
        ]),
      componentProps: {
        rows: 18,
        class: 'font-mono',
        placeholder: '请输入 Groovy 脚本',
      },
    },
  ];
}

/** 列表的搜索表单 */
export function useGridFormSchema(): VbenFormSchema[] {
  return [
    {
      fieldName: 'name',
      label: '名称',
      component: 'Input',
      componentProps: {
        placeholder: '请输入 Hook 名称',
        clearable: true,
      },
    },
    {
      fieldName: 'type',
      label: '类型',
      component: 'Select',
      componentProps: {
        clearable: true,
        options: getHookScriptTypeOptions(),
        placeholder: '请选择类型',
      },
    },
    {
      fieldName: 'status',
      label: '状态',
      component: 'Select',
      componentProps: {
        clearable: true,
        options: getIntDictOptions(DICT_TYPE.COMMON_STATUS),
        placeholder: '请选择状态',
      },
    },
  ];
}

/** 列表的字段 */
export function useGridColumns(
  onStatusChange?: (
    newStatus: number,
    row: AiHookRespVO,
  ) => PromiseLike<boolean | undefined>,
): VxeTableGridOptions<AiHookRespVO>['columns'] {
  const { hasAccessByCodes } = useAccess();
  return [
    {
      field: 'name',
      title: '名称',
      minWidth: 220,
      align: 'left',
      slots: { default: 'name' },
    },
    {
      field: 'type',
      title: '类型',
      width: 90,
      cellRender: {
        name: 'CellDict',
        props: { type: DICT_TYPE.AI_SCRIPT_TYPE },
      },
    },
    {
      field: 'className',
      title: '实现',
      minWidth: 220,
      align: 'left',
      slots: { default: 'className' },
    },
    {
      field: 'agentCount',
      title: '使用情况',
      width: 150,
      slots: { default: 'agentCount' },
    },
    {
      field: 'status',
      title: '状态',
      width: 90,
      cellRender: {
        attrs: { beforeChange: onStatusChange },
        name: 'CellSwitch',
        props: {
          disabled: !hasAccessByCodes(['ai1:hook:update']),
          activeValue: CommonStatusEnum.ENABLE,
          inactiveValue: CommonStatusEnum.DISABLE,
        },
      },
    },
    {
      field: 'updateTime',
      title: '更新时间',
      width: 180,
      formatter: 'formatDateTime',
    },
    {
      title: '操作',
      width: 150,
      fixed: 'right',
      slots: { default: 'actions' },
    },
  ];
}
