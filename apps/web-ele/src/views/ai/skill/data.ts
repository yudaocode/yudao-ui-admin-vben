import type { VbenFormSchema } from '#/adapter/form';
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { AiSkillRespVO } from '#/api/ai/skill';

import { CommonStatusEnum, DICT_TYPE } from '@vben/constants';
import { getIntDictOptions } from '@vben/hooks';
import { HTTP_URL_REGEX } from '@vben/utils';

import { z } from '#/adapter/form';

const PUBLIC_STATUS_OPTIONS = [
  { label: '已公开', value: true },
  { label: '未公开', value: false },
];

/** 新增/修改的表单：用户侧个人技能 */
export function useFormSchema(isUpdate = false): VbenFormSchema[] {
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
      label: '技能名称',
      help: '英文字母/数字/中划线，如 order-analysis',
      rules: z
        .string()
        .min(1, { message: '技能名称不能为空' })
        .max(100, { message: '技能名称不能超过 100 个字符' })
        .regex(/^[A-Z0-9]+(?:-[A-Z0-9]+)*$/i, {
          message: '仅支持英文字母、数字、中划线，且不能以中划线开头或结尾',
        }),
      componentProps: {
        placeholder: '请输入技能名称',
        maxlength: 100,
        disabled: isUpdate, // 名称创建后不可修改
      },
    },
    {
      component: 'Textarea',
      fieldName: 'description',
      label: '技能简介',
      help: '给人阅读的简介，用于列表与市场展示；模型看到的说明取自 SKILL.md 头信息的 description',
      rules: z
        .string()
        .max(1024, { message: '技能简介不能超过 1024 个字符' })
        .refine((value) => value.trim().length > 0, {
          message: '技能简介不能为空',
        }),
      componentProps: {
        placeholder: '请输入技能简介',
        rows: 3,
        maxlength: 1024,
        showCount: true,
      },
    },
    {
      component: 'Input',
      fieldName: 'version',
      label: '版本',
      rules: z
        .string()
        .min(1, { message: '版本不能为空' })
        .max(32, { message: '版本不能超过 32 个字符' })
        .default('1.0.0'),
      componentProps: {
        placeholder: '请输入版本',
        maxlength: 32,
        class: '!w-40',
      },
    },
    {
      fieldName: 'status',
      label: '状态',
      component: 'RadioGroup',
      componentProps: {
        options: getIntDictOptions(DICT_TYPE.COMMON_STATUS),
        isButton: true,
      },
      rules: z.number().default(CommonStatusEnum.ENABLE),
    },
  ];
}

/** 从 Git 导入技能的表单 */
export function useImportGitFormSchema(): VbenFormSchema[] {
  return [
    {
      fieldName: 'url',
      label: '仓库地址',
      component: 'Input',
      componentProps: {
        placeholder: 'https://github.com/yudaocode/ai-skills.git',
        maxlength: 500,
        clearable: true,
      },
      rules: z
        .string({ message: '仓库地址不能为空' })
        .trim()
        .min(1, '仓库地址不能为空')
        .regex(HTTP_URL_REGEX, '只支持 http / https 地址'),
    },
    {
      fieldName: 'branch',
      label: '分支',
      component: 'Input',
      componentProps: {
        placeholder: '留空取仓库的默认分支',
        maxlength: 200,
        clearable: true,
      },
    },
    {
      fieldName: 'directory',
      label: '子目录',
      component: 'Input',
      componentProps: {
        placeholder: 'skills/sql-daily-report',
        maxlength: 500,
        clearable: true,
      },
      description: '留空表示仓库根目录；该目录下需包含 SKILL.md',
    },
    {
      fieldName: 'token',
      label: '访问令牌',
      component: 'Input',
      componentProps: {
        placeholder: '公开仓库不用填写',
        maxlength: 500,
        type: 'password',
        showPassword: true,
        autocomplete: 'new-password',
      },
      description: '私有仓库填写 Personal Access Token，仅本次拉取使用，不落库',
    },
    {
      fieldName: 'overwrite',
      label: '',
      component: 'Checkbox',
      renderComponentContent: () => ({
        default: () => '覆盖我已有的同名技能（不勾选则新建一个）',
      }),
      rules: z.boolean().default(true),
    },
  ];
}

/** 列表的搜索表单：控制台额外支持按公开状态筛选 */
export function useGridFormSchema(manager = false): VbenFormSchema[] {
  const schema: VbenFormSchema[] = [
    {
      fieldName: 'name',
      label: '技能名称',
      component: 'Input',
      componentProps: {
        placeholder: '请输入技能名称',
        clearable: true,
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
  if (manager) {
    schema.push({
      fieldName: 'publicStatus',
      label: '是否公开',
      component: 'Select',
      componentProps: {
        clearable: true,
        options: PUBLIC_STATUS_OPTIONS,
        placeholder: '请选择是否公开',
      },
    });
  }
  return schema;
}

/** 列表的字段：manager 为控制台 Skills 管理，否则为个人 Skills 配置 */
export function useGridColumns(
  manager = false,
): VxeTableGridOptions<AiSkillRespVO>['columns'] {
  return [
    { field: 'id', title: '编号', width: 80 },
    { field: 'name', title: '技能名称', minWidth: 150 },
    { field: 'description', title: '技能简介', minWidth: 240 },
    { field: 'version', title: '版本', width: 90 },
    { field: 'fileCount', title: '文件数', width: 80 },
    ...(manager
      ? [
          {
            field: 'userId',
            title: '所有者',
            width: 110,
            formatter: ({ cellValue }: { cellValue?: number }) =>
              cellValue ? `用户#${cellValue}` : '-',
          },
          {
            field: 'publicStatus',
            title: '公开状态',
            width: 100,
            slots: { default: 'publicStatus' },
          },
        ]
      : []),
    {
      field: 'agentNames',
      title: '引用 Agent',
      minWidth: 180,
      slots: { default: 'agentNames' },
    },
    {
      field: 'status',
      title: '状态',
      width: 90,
      cellRender: {
        name: 'CellDict',
        props: { type: DICT_TYPE.COMMON_STATUS },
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
      width: manager ? 150 : 240,
      fixed: 'right',
      slots: { default: 'actions' },
    },
  ];
}
