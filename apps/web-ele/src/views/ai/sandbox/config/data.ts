import type { VbenFormSchema } from '#/adapter/form';
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { AiSandboxConfigRespVO } from '#/api/ai/sandbox';

import { useAccess } from '@vben/access';
import {
  AiSandboxBackendTypeEnum,
  AiSandboxSshAuthTypeEnum,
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

/** 是否为远程 Runner：经 SSH 在远程主机执行，需要主机、账号、认证与主机指纹 */
function isRemote(values?: Record<string, any>) {
  return values?.backendType === AiSandboxBackendTypeEnum.RUNNER_REMOTE;
}

/** 远程 Runner 是否使用口令认证 */
function isPasswordAuth(values?: Record<string, any>) {
  return values?.backendConfig?.authType === AiSandboxSshAuthTypeEnum.PASSWORD;
}

/** 绝对路径：Linux、macOS 以 / 开头；Runner 部署在 Windows 时为盘符或 UNC 路径 */
const ABSOLUTE_PATH_REGEXP = /^(\/|[A-Z]:[/\\]|\\\\)/i;

const HOST_REGEXP = /^\s*[\w.:-]+\s*$/; // 远程主机：主机名或 IP

const HOST_KEY_FINGERPRINT_REGEXP = /^\s*SHA256:[A-Z0-9+/]{43}=?\s*$/i; // 主机指纹：OpenSSH 的 SHA256 指纹

const SHELL_COMMAND_REGEXP = /^[\w.+-]{1,64}$/; // 允许执行的命令名

const SANDBOX_SSH_AUTH_TYPE_OPTIONS = [
  { label: '口令', value: AiSandboxSshAuthTypeEnum.PASSWORD },
  { label: '私钥', value: AiSandboxSshAuthTypeEnum.PRIVATE_KEY },
]; // 远程 Runner 的 SSH 认证方式

export const SANDBOX_TOOL_OPTIONS = [
  { label: '命令执行', value: 'shellEnabled' },
  { label: '文件读取', value: 'readEnabled' },
  { label: '文件写入', value: 'writeEnabled' },
]; // 沙箱提供的工具：表单合成一个多选，取值为配置上的开关字段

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
        placeholder: '请输入配置名称，例如：Python 沙箱',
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
      help: '创建后不能修改。本机、远程 Runner 直接在主机上执行命令，不做容器隔离，只授权给受信用户',
      dependencies: {
        triggerFields: ['id'],
        // 创建后不能修改执行后端
        disabled: (values) => !!values.id,
      },
      formItemClass: 'col-span-2',
      rules: z.number().default(AiSandboxBackendTypeEnum.DOCKER),
    },
    {
      fieldName: 'backendConfig.image',
      label: '容器镜像',
      component: 'Input',
      componentProps: {
        placeholder: '请输入容器镜像，例如：python:3.12-slim',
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
      fieldName: 'backendConfig.host',
      label: '远程主机',
      component: 'Input',
      componentProps: {
        placeholder: 'Linux 或 Windows 主机的域名或 IP，例如：10.0.0.8',
        maxlength: 255,
      },
      dependencies: {
        triggerFields: ['backendType'],
        show: isRemote,
      },
      rules: z
        .string({ message: '远程主机不能为空' })
        .refine((value) => value.trim().length > 0, {
          message: '远程主机不能为空',
        })
        .refine((value) => HOST_REGEXP.test(value), {
          message: '远程主机只能是主机名或 IP',
        }),
    },
    {
      fieldName: 'backendConfig.port',
      label: '端口',
      component: 'InputNumber',
      componentProps: {
        class: '!w-full',
        min: 1,
        max: 65_535,
        precision: 0,
        controlsPosition: 'right',
      },
      defaultValue: 22,
      dependencies: {
        triggerFields: ['backendType'],
        show: isRemote,
      },
      rules: 'required',
    },
    {
      fieldName: 'backendConfig.username',
      label: '用户名',
      component: 'Input',
      componentProps: {
        placeholder: 'SSH 登录用户，建议使用专用的非 root、非管理员用户',
        maxlength: 64,
      },
      dependencies: {
        triggerFields: ['backendType'],
        show: isRemote,
      },
      formItemClass: 'col-span-2',
      rules: z
        .string({ message: 'SSH 用户名不能为空' })
        .refine((value) => value.trim().length > 0, {
          message: 'SSH 用户名不能为空',
        }),
    },
    {
      fieldName: 'backendConfig.authType',
      label: '认证方式',
      component: 'RadioGroup',
      componentProps: {
        options: SANDBOX_SSH_AUTH_TYPE_OPTIONS,
      },
      defaultValue: AiSandboxSshAuthTypeEnum.PASSWORD,
      dependencies: {
        triggerFields: ['backendType'],
        show: isRemote,
      },
      formItemClass: 'col-span-2',
      rules: 'required',
    },
    {
      fieldName: 'backendConfig.password',
      label: '口令',
      component: 'Input',
      componentProps: {
        type: 'password',
        showPassword: true,
        autocomplete: 'new-password',
        placeholder: '请输入 SSH 口令',
        maxlength: 256,
      },
      dependencies: {
        triggerFields: ['backendType', 'backendConfig.authType'],
        show: (values) => isRemote(values) && isPasswordAuth(values),
      },
      formItemClass: 'col-span-2',
      rules: 'required',
    },
    {
      fieldName: 'backendConfig.privateKey',
      label: '私钥',
      component: 'Textarea',
      componentProps: {
        rows: 4,
        autocomplete: 'off',
        placeholder: '粘贴无口令保护的私钥，以 -----BEGIN 开头的完整内容',
        maxlength: 16_384,
      },
      dependencies: {
        triggerFields: ['backendType', 'backendConfig.authType'],
        show: (values) => isRemote(values) && !isPasswordAuth(values),
      },
      formItemClass: 'col-span-2',
      rules: 'required',
    },
    {
      fieldName: 'backendConfig.hostKeyFingerprint',
      label: '主机指纹',
      component: 'Input',
      componentProps: {
        placeholder: '例如：SHA256:uNiVztksCsDhcc0u9e8BujQXVUpKZIDTMczCvj3tD2s',
        maxlength: 64,
      },
      help: String.raw`连接时校验远程主机的公钥，不一致即拒绝连接。可在远程主机执行 ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub（Windows 为 C:\ProgramData\ssh\ssh_host_ed25519_key.pub）获取 SHA256: 开头的指纹。系统自动识别：Linux 用 bash，Windows 需 OpenSSH 服务端与 PowerShell 5.1`,
      dependencies: {
        triggerFields: ['backendType'],
        show: isRemote,
      },
      formItemClass: 'col-span-2',
      rules: z
        .string({ message: '主机指纹不能为空' })
        .refine((value) => value.trim().length > 0, {
          message: '主机指纹不能为空',
        })
        .refine((value) => HOST_KEY_FINGERPRINT_REGEXP.test(value), {
          message: '主机指纹应为 SHA256: 开头的 OpenSSH 指纹',
        }),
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
        controlsPosition: 'right',
      },
      defaultValue: 1200,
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
      help: '同一用户在同一 Agent 下的会话共用容器，会话之间不隔离，命令可以访问彼此的目录与进程',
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
        controlsPosition: 'right',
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
        controlsPosition: 'right',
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
        controlsPosition: 'right',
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
      dependencies: {
        triggerFields: ['backendType'],
        show: isDocker,
      },
      rules: z.boolean().default(false),
    },
    {
      fieldName: 'tools',
      label: '提供的工具',
      component: 'CheckboxGroup',
      componentProps: {
        options: SANDBOX_TOOL_OPTIONS,
      },
      defaultValue: SANDBOX_TOOL_OPTIONS.map((option) => option.value),
      formItemClass: 'col-span-2',
      rules: z.array(z.string()).default([]),
    },
    {
      fieldName: 'allowedShellCommands',
      label: '允许的命令',
      component: 'Select',
      componentProps: {
        allowCreate: true,
        clearable: true,
        defaultFirstOption: true,
        filterable: true,
        multiple: true,
        noDataText: '输入命令名后回车',
        reserveKeyword: false,
        placeholder: '输入命令名后回车；为空表示不限制',
      },
      help: '这只是对模型的约束，不是安全边界：加入 bash、sh、env、xargs 这类可以再执行其它命令的程序，等于不限制',
      dependencies: {
        triggerFields: ['tools'],
        show: (values) => values.tools?.includes('shellEnabled'),
      },
      formItemClass: 'col-span-2',
      rules: z
        .array(z.string())
        .max(50, '允许的命令最多 50 个')
        .default([])
        .superRefine((commands, ctx) => {
          const invalid = commands.find(
            (command) => !SHELL_COMMAND_REGEXP.test(command),
          );
          if (invalid !== undefined) {
            ctx.addIssue({
              code: 'custom',
              message: `「${invalid}」不是命令名：只能由字母、数字、点、下划线、加号、减号组成`,
            });
          }
        }),
    },
    {
      fieldName: 'userIds',
      label: '可用用户',
      component: 'ApiSelect',
      componentProps: {
        api: getSimpleUserList,
        labelField: 'nickname',
        valueField: 'id',
        multiple: true,
        clearable: true,
        filterable: true,
        placeholder: '请选择本租户的用户；为空表示不授权任何用户',
      },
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
        clearable: true,
      },
    },
    {
      fieldName: 'backendType',
      label: '执行后端',
      component: 'Select',
      componentProps: {
        options: getIntDictOptions(DICT_TYPE.AI_SANDBOX_BACKEND_TYPE),
        placeholder: '请选择执行后端',
        clearable: true,
      },
    },
    {
      fieldName: 'status',
      label: '状态',
      component: 'Select',
      componentProps: {
        options: getIntDictOptions(DICT_TYPE.COMMON_STATUS),
        placeholder: '请选择状态',
        clearable: true,
      },
    },
  ];
}

/** 列表的字段 */
export function useGridColumns(
  onStatusChange?: (
    newStatus: number,
    row: AiSandboxConfigRespVO,
  ) => PromiseLike<boolean | undefined>,
): VxeTableGridOptions<AiSandboxConfigRespVO>['columns'] {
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
      field: 'backendConfig.image',
      title: '容器镜像',
      minWidth: 160,
    },
    {
      field: 'backendConfig.host',
      title: '远程主机',
      minWidth: 180,
      slots: { default: 'remoteHost' },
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
          disabled: !hasAccessByCodes(['ai:sandbox:update']),
          activeValue: CommonStatusEnum.ENABLE,
          inactiveValue: CommonStatusEnum.DISABLE,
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
