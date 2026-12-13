import type { VbenFormSchema } from '#/adapter/form';
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { AiSandboxApi } from '#/api/ai1/sandbox';

import { useAccess } from '@vben/access';
import {
  AiSandboxBackendTypeEnum,
  CommonStatusEnum,
  DICT_TYPE,
} from '@vben/constants';
import { getIntDictOptions } from '@vben/hooks';
import { isPositiveId } from '@vben/utils';

import { z } from '#/adapter/form';
import { getSimpleUserList } from '#/api/system/user';

/** 是否为 Docker 后端：镜像、闲置回收、复用容器、资源限制只对 Docker 生效 */
function isDocker(values?: Record<string, any>) {
  return values?.backendType === AiSandboxBackendTypeEnum.DOCKER;
}

/** 绝对路径：Linux、macOS 以 / 开头；Runner 部署在 Windows 时为盘符或 UNC 路径 */
const ABSOLUTE_PATH_REGEXP = /^(\/|[A-Z]:[/\\]|\\\\)/i;

/** 用户编号：安全整数，或后端按十进制字符串序列化的大 ID；提交时原样保留 */
const userIdSchema = z
  .union([z.number(), z.string()])
  .refine(isPositiveId, '用户编号无效');

/** 新增/修改的表单 */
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
      label: '配置名称',
      component: 'Input',
      componentProps: {
        placeholder: 'Agent 下拉直接显示，例如：Python 沙箱',
        maxlength: 64,
      },
      formItemClass: 'col-span-2',
      rules: 'required',
    },
    {
      fieldName: 'backendType',
      label: '执行后端',
      component: 'RadioGroup',
      componentProps: {
        options: getIntDictOptions(DICT_TYPE.AI_SANDBOX_BACKEND_TYPE),
      },
      help: ({ rootValues }) =>
        `${
          isDocker(rootValues)
            ? '命令与文件读写都在容器内以非 root 用户执行。'
            : 'Runner 在服务所在主机上直接执行（Linux、macOS 用 bash，Windows 用 cmd.exe），不做容器隔离；须由部署管理员开启 yudao.ai1.sandbox.runner-enabled，只授权给受信用户。'
        }创建后不能修改执行后端。`,
      dependencies: {
        triggerFields: ['id'],
        // 创建后不能修改执行后端
        disabled: (values) => !!values.id,
      },
      formItemClass: 'col-span-2',
      rules: z.number().default(AiSandboxBackendTypeEnum.DOCKER),
    },
    {
      fieldName: 'image',
      label: '容器镜像',
      component: 'Input',
      componentProps: {
        placeholder:
          '需提供 /bin/sh、sleep 与 realpath，建议带 digest 固定版本，例如：python:3.12-slim',
        maxlength: 255,
      },
      dependencies: {
        triggerFields: ['backendType'],
        show: isDocker,
      },
      formItemClass: 'col-span-2',
      rules: 'required',
    },
    {
      fieldName: 'workspaceRoot',
      label: '工作目录根',
      component: 'Input',
      componentProps: {
        placeholder:
          '部署配置的工作目录基准下直属的目录，例如：/data/ai1-sandbox/dev',
        maxlength: 512,
      },
      help: ({ rootValues }) =>
        `须是服务配置 yudao.ai1.sandbox.workspace-base 下直属的真实目录（不能是符号链接、不能嵌套）；在其下建「租户/实例编号」等会话目录${
          isDocker(rootValues) ? '，挂载到容器的 /workspace' : ''
        }；修改只影响之后新建的实例`,
      formItemClass: 'col-span-2',
      rules: z
        .string({ message: '工作目录根不能为空' })
        .refine((value) => value.trim().length > 0, {
          message: '工作目录根不能为空',
        })
        .refine((value) => ABSOLUTE_PATH_REGEXP.test(value.trim()), {
          message: '工作目录根必须是绝对路径',
        }),
    },
    {
      fieldName: 'idleTimeoutSeconds',
      label: '闲置回收（秒）',
      component: 'InputNumber',
      componentProps: {
        class: '!w-full',
        min: 1,
        step: 60,
        precision: 0,
      },
      defaultValue: 1200,
      help: '执行结束后闲置超过该时间回收容器，会话与文件保留',
      dependencies: {
        triggerFields: ['backendType'],
        show: isDocker,
      },
      formItemClass: 'col-span-2',
      rules: 'required',
    },
    {
      fieldName: 'reuseEnabled',
      label: '复用容器',
      component: 'Switch',
      componentProps: { class: 'w-auto' }, // 表单统一 w-full，开关保持原宽
      help: '开启后，同一用户在同一 Agent 下的新会话复用已有容器，各用 /workspace/会话编号 子目录；同一容器内的会话之间不隔离，命令可以访问彼此的目录与进程。修改只影响之后首次使用沙箱的会话，已关联的会话沿用原容器',
      dependencies: {
        triggerFields: ['backendType'],
        show: isDocker,
      },
      formItemClass: 'col-span-2',
      rules: z.boolean().default(false),
    },
    {
      fieldName: 'backendConfig.cpus',
      label: 'CPU 上限',
      component: 'InputNumber',
      componentProps: {
        class: '!w-full',
        min: 0.1,
        max: 64,
        step: 0.5,
        precision: 1,
        placeholder: '默认 1',
      },
      dependencies: {
        triggerFields: ['backendType'],
        show: isDocker,
      },
    },
    {
      fieldName: 'backendConfig.memoryMb',
      label: '内存上限（MB）',
      component: 'InputNumber',
      componentProps: {
        class: '!w-full',
        min: 64,
        max: 262_144,
        step: 256,
        precision: 0,
        placeholder: '默认 1024',
      },
      dependencies: {
        triggerFields: ['backendType'],
        show: isDocker,
      },
    },
    {
      fieldName: 'backendConfig.pidsLimit',
      label: '进程数上限',
      component: 'InputNumber',
      componentProps: {
        class: '!w-full',
        min: 16,
        max: 65_536,
        step: 16,
        precision: 0,
        placeholder: '默认 256',
      },
      dependencies: {
        triggerFields: ['backendType'],
        show: isDocker,
      },
    },
    {
      fieldName: 'backendConfig.networkEnabled',
      label: '允许外网',
      component: 'Switch',
      componentProps: { class: 'w-auto' }, // 表单统一 w-full，开关保持原宽
      dependencies: {
        triggerFields: ['backendType'],
        show: isDocker,
      },
      rules: z.boolean().default(false),
    },
    {
      fieldName: 'userIds',
      label: '可用用户',
      component: 'ApiSelect',
      componentProps: {
        api: getSimpleUserList,
        labelField: 'nickname',
        valueField: 'id',
        mode: 'multiple',
        allowClear: true,
        showSearch: true,
        optionFilterProp: 'label',
        placeholder: '请选择本租户的用户；为空表示不授权任何用户',
      },
      help: '同时限制 Agent 编辑人能否绑定、会话的实际用户能否使用；公开或转用的 Agent 不授予沙箱权限',
      dependencies: {
        triggerFields: ['status'],
        // 开启前至少授权一个用户
        rules: (values) =>
          values.status === CommonStatusEnum.ENABLE
            ? z
                .array(userIdSchema, {
                  message: '开启前请至少选择一个可用用户',
                })
                .min(1, { message: '开启前请至少选择一个可用用户' })
            : z.array(userIdSchema).default([]),
      },
      formItemClass: 'col-span-2',
      rules: z.array(userIdSchema).default([]),
    },
    {
      fieldName: 'status',
      label: '状态',
      component: 'RadioGroup',
      componentProps: {
        options: getIntDictOptions(DICT_TYPE.COMMON_STATUS),
        buttonStyle: 'solid',
        optionType: 'button',
      },
      help: '新增默认关闭：选择可用用户、测试通过后再开启',
      formItemClass: 'col-span-2',
      rules: z.number().default(CommonStatusEnum.DISABLE),
    },
  ];
}

/** 列表的搜索表单 */
export function useGridFormSchema(): VbenFormSchema[] {
  return [
    {
      fieldName: 'name',
      label: '配置名称',
      component: 'Input',
      componentProps: {
        placeholder: '请输入配置名称',
        allowClear: true,
      },
    },
    {
      fieldName: 'backendType',
      label: '执行后端',
      component: 'Select',
      componentProps: {
        options: getIntDictOptions(DICT_TYPE.AI_SANDBOX_BACKEND_TYPE),
        placeholder: '请选择执行后端',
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
  ];
}

/** 列表的字段 */
export function useGridColumns(
  onStatusChange?: (
    newStatus: number,
    row: AiSandboxApi.SandboxConfig,
  ) => PromiseLike<boolean | undefined>,
): VxeTableGridOptions<AiSandboxApi.SandboxConfig>['columns'] {
  const { hasAccessByCodes } = useAccess();
  return [
    {
      field: 'id',
      title: '编号',
      minWidth: 80,
    },
    {
      field: 'name',
      title: '配置名称',
      minWidth: 140,
    },
    {
      field: 'backendType',
      title: '执行后端',
      minWidth: 110,
      cellRender: {
        name: 'CellDict',
        props: { type: DICT_TYPE.AI_SANDBOX_BACKEND_TYPE },
      },
    },
    {
      field: 'image',
      title: '镜像',
      minWidth: 180,
    },
    {
      field: 'userIds',
      title: '可用用户',
      minWidth: 180,
      slots: { default: 'users' },
    },
    {
      field: 'agentNames',
      title: '绑定 Agent',
      minWidth: 180,
      slots: { default: 'agents' },
    },
    {
      field: 'reuseEnabled',
      title: '复用容器',
      minWidth: 90,
      slots: { default: 'reuse' },
    },
    {
      field: 'activeInstanceCount',
      title: '未回收容器',
      minWidth: 100,
    },
    {
      field: 'status',
      title: '状态',
      minWidth: 90,
      cellRender: {
        attrs: { beforeChange: onStatusChange },
        name: 'CellSwitch',
        props: {
          disabled: !hasAccessByCodes(['ai1:sandbox:update']),
          checkedValue: CommonStatusEnum.ENABLE,
          unCheckedValue: CommonStatusEnum.DISABLE,
        },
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
      width: 260,
      fixed: 'right',
      slots: { default: 'actions' },
    },
  ];
}
