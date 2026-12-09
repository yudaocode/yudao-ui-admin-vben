import type { VbenFormSchema } from '#/adapter/form';

import { z } from '#/adapter/form';

/** 合同配置的表单 */
export const schema: VbenFormSchema[] = [
  {
    component: 'RadioGroup',
    fieldName: 'notifyEnabled',
    label: '提前提醒设置',
    componentProps: {
      options: [
        { label: '提醒', value: true },
        { label: '不提醒', value: false },
      ],
    },
    defaultValue: true,
  },
  {
    component: 'InputNumber',
    fieldName: 'notifyDays',
    componentProps: {
      min: 0,
      precision: 0,
      placeholder: '请输入天数',
      class: '!w-full',
    },
    renderComponentContent: () => ({
      addonBefore: () => '提前',
      addonAfter: () => '天提醒',
    }),
    rules: z.preprocess(
      (value) => (value === '' || value === null ? undefined : value),
      z.coerce.number().int().min(0, '天数不能小于 0'),
    ),
    dependencies: {
      triggerFields: ['notifyEnabled'],
      show: (values) => values.notifyEnabled,
      trigger(values, actions) {
        if (!values.notifyEnabled) {
          void actions.setFieldValue('notifyDays', undefined);
        }
      },
    },
  },
];
