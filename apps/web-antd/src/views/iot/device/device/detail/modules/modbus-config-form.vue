<!-- Modbus 连接配置弹窗 -->
<script lang="ts" setup>
import type { IotDeviceModbusConfigRespVO } from '#/api/iot/device/modbus/config';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import {
  CommonStatusEnum,
  DICT_TYPE,
  ModbusFrameFormatEnum,
  ModbusModeEnum,
} from '@vben/constants';
import { getDictOptions } from '@vben/hooks';

import { message } from 'ant-design-vue';

import { useVbenForm, z } from '#/adapter/form';
import { saveDeviceModbusConfig } from '#/api/iot/device/modbus/config';
import { ProtocolTypeEnum } from '#/api/iot/product/product';
import { $t } from '#/locales';

const emit = defineEmits<{ success: [] }>();

const formData = ref<IotDeviceModbusConfigRespVO>();
const deviceId = ref<number>(0);
const protocolType = ref<string>('');

const isClient = computed(
  () => protocolType.value === ProtocolTypeEnum.MODBUS_TCP_CLIENT,
); // 是否为 Client 模式
const isServer = computed(
  () => protocolType.value === ProtocolTypeEnum.MODBUS_TCP_SERVER,
); // 是否为 Server 模式

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-2',
    labelWidth: 120,
  },
  layout: 'horizontal',
  schema: [
    {
      component: 'Input',
      fieldName: 'id',
      dependencies: {
        triggerFields: [''],
        show: () => false,
      },
    },
    {
      fieldName: 'ip',
      label: 'IP 地址',
      component: 'Input',
      componentProps: {
        placeholder: '请输入 Modbus 服务器 IP 地址',
      },
      // Client 模式专有字段：必填；Server 模式不显示也不校验
      dependencies: {
        triggerFields: [''],
        show: () => isClient.value,
        rules: () =>
          isClient.value ? z.string().min(1, '请输入 IP 地址') : null,
      },
    },
    {
      fieldName: 'port',
      label: '端口',
      component: 'InputNumber',
      componentProps: {
        class: '!w-full',
        placeholder: '请输入端口',
        min: 1,
        max: 65_535,
      },
      dependencies: {
        triggerFields: [''],
        show: () => isClient.value,
        rules: () =>
          isClient.value
            ? z.number({ message: '请输入端口' }).min(1).max(65_535)
            : null,
      },
      defaultValue: 502,
    },
    {
      fieldName: 'slaveId',
      label: '从站地址',
      component: 'InputNumber',
      componentProps: {
        class: '!w-full',
        placeholder: '请输入从站地址，范围 1-247',
        min: 1,
        max: 247,
      },
      rules: z.number().min(1, '请输入从站地址').max(247),
      defaultValue: 1,
    },
    {
      fieldName: 'timeout',
      label: '连接超时(ms)',
      component: 'InputNumber',
      componentProps: {
        class: '!w-full',
        placeholder: '请输入连接超时时间',
        min: 1000,
        step: 1000,
      },
      dependencies: {
        triggerFields: [''],
        show: () => isClient.value,
        rules: () =>
          isClient.value
            ? z.number({ message: '请输入连接超时时间' }).min(1000)
            : null,
      },
      defaultValue: 3000,
    },
    {
      fieldName: 'retryInterval',
      label: '重试间隔(ms)',
      component: 'InputNumber',
      componentProps: {
        class: '!w-full',
        placeholder: '请输入重试间隔',
        min: 1000,
        step: 1000,
      },
      dependencies: {
        triggerFields: [''],
        show: () => isClient.value,
        rules: () =>
          isClient.value
            ? z.number({ message: '请输入重试间隔' }).min(1000)
            : null,
      },
      defaultValue: 10_000,
    },
    {
      fieldName: 'mode',
      label: '工作模式',
      component: 'RadioGroup',
      componentProps: {
        options: getDictOptions(DICT_TYPE.IOT_MODBUS_MODE, 'number'),
      },
      dependencies: {
        triggerFields: [''],
        show: () => isServer.value, // Server 模式专有字段：工作模式
      },
      rules: 'required',
      defaultValue: ModbusModeEnum.POLLING,
    },
    {
      fieldName: 'frameFormat',
      label: '帧格式',
      component: 'RadioGroup',
      componentProps: {
        options: getDictOptions(DICT_TYPE.IOT_MODBUS_FRAME_FORMAT, 'number'),
      },
      dependencies: {
        triggerFields: [''],
        show: () => isServer.value, // Server 模式专有字段：帧格式
      },
      rules: 'required',
      defaultValue: ModbusFrameFormatEnum.MODBUS_TCP,
    },
    {
      fieldName: 'status',
      label: '状态',
      component: 'RadioGroup',
      componentProps: {
        options: getDictOptions(DICT_TYPE.COMMON_STATUS, 'number'),
        buttonStyle: 'solid',
        optionType: 'button',
      },
      rules: z.number().default(CommonStatusEnum.ENABLE),
    },
  ],
  showDefaultActions: false,
});

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    // 校验表单
    const { valid } = await formApi.validate();
    if (!valid) {
      return;
    }
    modalApi.lock();
    // 提交表单
    const data =
      (await formApi.getValues()) as IotDeviceModbusConfigRespVO;
    try {
      data.deviceId = deviceId.value;
      await saveDeviceModbusConfig(data);
      // 关闭并提示
      await modalApi.close();
      emit('success');
      message.success($t('ui.actionMessage.operationSuccess'));
    } finally {
      modalApi.unlock();
    }
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      formData.value = undefined;
      return;
    }
    // 加载数据
    const data = modalApi.getData() as {
      config?: IotDeviceModbusConfigRespVO;
      deviceId: number;
      protocolType: string;
    };
    if (!data) {
      return;
    }
    deviceId.value = data.deviceId;
    protocolType.value = data.protocolType;
    if (!data.config) {
      return;
    }
    // 设置到 values
    formData.value = { ...data.config };
    await formApi.setValues(formData.value);
  },
});
</script>

<template>
  <Modal title="编辑 Modbus 连接配置" class="w-[600px]">
    <Form class="mx-4" />
  </Modal>
</template>
