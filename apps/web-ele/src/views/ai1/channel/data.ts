import type { VbenFormSchema } from '#/adapter/form';
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { AiChannelRespVO } from '#/api/ai1/channel';

import { useAccess } from '@vben/access';
import {
  AiChannelTypeEnum,
  CommonStatusEnum,
  DICT_TYPE,
} from '@vben/constants';
import { getIntDictOptions } from '@vben/hooks';

import { z } from '#/adapter/form';

export const CHANNEL_RECEIVER_MAX_COUNT = 20; // 收件人数量上限
const MAIL_REGEXP = /^[^\s@]+@[^\s@]+\.[^\s@]+$/; // 邮箱的格式
/** Webhook 地址的输入提示 */
const WEBHOOK_PLACEHOLDERS: Record<number, string> = {
  [AiChannelTypeEnum.FEISHU]:
    '例如 https://open.feishu.cn/open-apis/bot/v2/hook/xxxx',
  [AiChannelTypeEnum.DING_TALK]:
    '例如 https://oapi.dingtalk.com/robot/send?access_token=xxxx',
  [AiChannelTypeEnum.WE_COM]:
    '例如 https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=xxxx',
};

/** 是否邮件渠道 */
function isMail(values?: Record<string, any>) {
  return values?.type === AiChannelTypeEnum.MAIL;
}

/** 是否群机器人渠道：飞书、钉钉、企业微信 */
function isWebhook(values?: Record<string, any>) {
  return !!values?.type && !isMail(values);
}

/** 是否支持加签密钥：企业微信群机器人没有加签 */
function isSecretSupported(values?: Record<string, any>) {
  return (
    values?.type === AiChannelTypeEnum.FEISHU ||
    values?.type === AiChannelTypeEnum.DING_TALK
  );
}

/** 切换渠道类型后的凭证配置：邮件默认 465 端口并开启 SSL */
export function getDefaultChannelConfig(type?: number) {
  return type === AiChannelTypeEnum.MAIL
    ? { port: 465, sslEnable: true, receivers: [] }
    : {};
}

/** 新增/修改的表单：一行一个字段，凭证配置随渠道类型切换 */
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
      label: '渠道名称',
      component: 'Input',
      componentProps: {
        placeholder: '请输入渠道名称',
        maxlength: 100,
        showWordLimit: true,
      },
      rules: 'required',
    },
    {
      fieldName: 'type',
      label: '渠道类型',
      component: 'Select',
      componentProps: {
        options: getIntDictOptions(DICT_TYPE.AI_CHANNEL_TYPE),
        placeholder: '请选择渠道类型',
      },
      dependencies: {
        triggerFields: ['id'],
        // 创建后不能修改渠道类型
        disabled: (values) => !!values.id,
      },
      rules: 'selectRequired',
    },
    // 凭证配置：飞书、钉钉、企业微信
    {
      fieldName: 'config.webhookUrl',
      label: 'Webhook 地址',
      component: 'Textarea',
      dependencies: {
        triggerFields: ['type'],
        show: isWebhook,
        componentProps: (values) => ({
          rows: 2,
          maxlength: 1024,
          placeholder:
            WEBHOOK_PLACEHOLDERS[values.type] ||
            '请输入群机器人的 Webhook 地址',
        }),
      },
      rules: z
        .string({ message: 'Webhook 地址不能为空' })
        .min(1, 'Webhook 地址不能为空')
        .regex(/^https?:\/\/\S+$/i, 'Webhook 地址只支持 http / https'),
    },
    {
      fieldName: 'config.secret',
      label: '加签密钥',
      component: 'Input',
      componentProps: {
        placeholder: '机器人的安全设置选择「加签」时填写，没有开启可以不填',
        maxlength: 255,
        clearable: true,
      },
      dependencies: {
        triggerFields: ['type'],
        show: isSecretSupported,
      },
    },
    // 凭证配置：邮件
    {
      fieldName: 'config.host',
      label: 'SMTP 主机',
      component: 'Input',
      componentProps: {
        placeholder: '例如 smtp.qq.com',
        maxlength: 255,
      },
      dependencies: {
        triggerFields: ['type'],
        show: isMail,
      },
      rules: 'required',
    },
    {
      fieldName: 'config.port',
      label: 'SMTP 端口',
      component: 'InputNumber',
      componentProps: {
        class: '!w-40',
        min: 1,
        max: 65_535,
        precision: 0,
        controlsPosition: 'right',
      },
      dependencies: {
        triggerFields: ['type'],
        show: isMail,
      },
      rules: 'required',
    },
    {
      fieldName: 'config.sslEnable',
      label: '开启 SSL',
      component: 'Switch',
      dependencies: {
        triggerFields: ['type'],
        show: isMail,
      },
    },
    {
      fieldName: 'config.username',
      label: 'SMTP 账号',
      component: 'Input',
      componentProps: {
        placeholder: '例如 notice@example.com',
        maxlength: 255,
      },
      dependencies: {
        triggerFields: ['type'],
        show: isMail,
      },
      rules: 'required',
    },
    {
      fieldName: 'config.password',
      label: 'SMTP 密码',
      component: 'Input',
      componentProps: {
        type: 'password',
        showPassword: true,
        placeholder: '请输入 SMTP 密码或授权码',
        maxlength: 255,
      },
      dependencies: {
        triggerFields: ['type'],
        show: isMail,
      },
      rules: 'required',
    },
    {
      fieldName: 'config.from',
      label: '发件人邮箱',
      component: 'Input',
      componentProps: {
        placeholder: '不填时使用 SMTP 账号',
        maxlength: 255,
        clearable: true,
      },
      dependencies: {
        triggerFields: ['type'],
        show: isMail,
      },
      rules: z
        .string()
        .regex(MAIL_REGEXP, '发件人邮箱格式不正确')
        .optional()
        .or(z.literal('')),
    },
    {
      fieldName: 'config.receivers',
      label: '收件人邮箱',
      component: 'Select',
      componentProps: {
        allowCreate: true,
        defaultFirstOption: true,
        filterable: true,
        multiple: true,
        multipleLimit: CHANNEL_RECEIVER_MAX_COUNT,
        noDataText: '输入邮箱后按回车添加',
        reserveKeyword: false,
        placeholder: '输入邮箱后按回车添加，可以添加多个',
      },
      dependencies: {
        triggerFields: ['type'],
        show: isMail,
      },
      rules: z
        .array(z.string(), { message: '收件人邮箱不能为空' })
        .min(1, '收件人邮箱不能为空')
        .max(
          CHANNEL_RECEIVER_MAX_COUNT,
          `收件人邮箱最多 ${CHANNEL_RECEIVER_MAX_COUNT} 个`,
        )
        .superRefine((receivers, ctx) => {
          const invalid = receivers.find((item) => !MAIL_REGEXP.test(item));
          if (invalid !== undefined) {
            ctx.addIssue({
              code: 'custom',
              message: `收件人邮箱格式不正确：${invalid}`,
            });
          }
        }),
    },
    {
      fieldName: 'status',
      label: '状态',
      component: 'RadioGroup',
      componentProps: {
        options: getIntDictOptions(DICT_TYPE.COMMON_STATUS),
      },
      rules: z.number().default(CommonStatusEnum.ENABLE),
    },
    {
      fieldName: 'remark',
      label: '备注',
      component: 'Textarea',
      componentProps: {
        rows: 2,
        placeholder: '请输入备注',
        maxlength: 255,
        showWordLimit: true,
      },
    },
  ];
}

/** 列表的搜索表单；控制台多一个状态筛选 */
export function useGridFormSchema(manager = false): VbenFormSchema[] {
  const schema: VbenFormSchema[] = [
    {
      fieldName: 'name',
      label: '渠道名称',
      component: 'Input',
      componentProps: {
        placeholder: '请输入渠道名称',
        clearable: true,
      },
    },
    {
      fieldName: 'type',
      label: '渠道类型',
      component: 'Select',
      componentProps: {
        options: getIntDictOptions(DICT_TYPE.AI_CHANNEL_TYPE),
        placeholder: '请选择渠道类型',
        clearable: true,
      },
    },
  ];
  if (manager) {
    schema.push({
      fieldName: 'status',
      label: '状态',
      component: 'Select',
      componentProps: {
        options: getIntDictOptions(DICT_TYPE.COMMON_STATUS),
        placeholder: '请选择状态',
        clearable: true,
      },
    });
  }
  return schema;
}

/** 列表的字段：控制台展示所属用户、创建时间，只能启用、停用；【我的】带操作列 */
export function useGridColumns(
  manager: boolean,
  onStatusChange?: (
    newStatus: number,
    row: AiChannelRespVO,
  ) => PromiseLike<boolean | undefined>,
): VxeTableGridOptions<AiChannelRespVO>['columns'] {
  const { hasAccessByCodes } = useAccess();
  return [
    {
      field: 'id',
      title: '编号',
      minWidth: 80,
    },
    {
      field: 'name',
      title: '渠道名称',
      minWidth: 140,
    },
    {
      field: 'type',
      title: '渠道类型',
      minWidth: 100,
      cellRender: {
        name: 'CellDict',
        props: { type: DICT_TYPE.AI_CHANNEL_TYPE },
      },
    },
    ...(manager
      ? [
          {
            field: 'userNickname',
            title: '所属用户',
            minWidth: 110,
            formatter: ({ row }: { row: AiChannelRespVO }) =>
              row.userNickname || String(row.userId ?? ''),
          },
        ]
      : []),
    {
      field: 'status',
      title: '状态',
      minWidth: 90,
      cellRender: {
        attrs: { beforeChange: onStatusChange },
        name: 'CellSwitch',
        props: {
          disabled: !hasAccessByCodes([
            manager ? 'ai1:channel:manage' : 'ai1:channel:update',
          ]),
          activeValue: CommonStatusEnum.ENABLE,
          inactiveValue: CommonStatusEnum.DISABLE,
        },
      },
    },
    {
      field: 'remark',
      title: '备注',
      minWidth: 140,
    },
    ...(manager
      ? [
          {
            field: 'createTime',
            title: '创建时间',
            minWidth: 180,
            formatter: 'formatDateTime',
          },
        ]
      : [
          {
            title: '操作',
            width: 220,
            fixed: 'right',
            slots: { default: 'actions' },
          },
        ]),
  ] as VxeTableGridOptions<AiChannelRespVO>['columns'];
}
