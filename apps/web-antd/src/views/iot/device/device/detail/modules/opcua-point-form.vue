<!-- OPC UA 点位表单弹窗 -->
<script lang="ts" setup>
import type { VbenFormSchema } from '#/adapter/form';
import type {
  IotDeviceOpcUaPointRespVO,
  IotDeviceOpcUaPointSaveReqVO,
} from '#/api/iot/device/opcua/point';
import type { IotThingModelRespVO } from '#/api/iot/thing-model';

import { computed, h, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import {
  CommonStatusEnum,
  DICT_TYPE,
  IoTThingModelAccessModeEnum,
  IoTThingModelTypeEnum,
  OpcUaCollectModeEnum,
  OpcUaCollectModeOptions,
} from '@vben/constants';
import { getIntDictOptions } from '@vben/hooks';

import { message } from 'ant-design-vue';

import { useVbenForm, z } from '#/adapter/form';
import {
  createDeviceOpcUaPoint,
  getDeviceOpcUaPoint,
  updateDeviceOpcUaPoint,
} from '#/api/iot/device/opcua/point';
import { $t } from '#/locales';

const emit = defineEmits<{ success: [] }>();

const title = computed(
  () => `${formData.value?.id ? '编辑' : '新增'} OPC UA 点位`,
);
const formData = ref<IotDeviceOpcUaPointRespVO>();
const deviceId = ref<number>(0);
const thingModelList = ref<IotThingModelRespVO[]>([]);

const propertyList = computed(() =>
  thingModelList.value.filter(
    (item) => Number(item.type) === IoTThingModelTypeEnum.PROPERTY,
  ),
); // 属性类型的物模型

/**
 * NodeId 语法：
 * 1. nsu= 的命名空间 URI 不能为空白，也不能带首尾空白；
 * 2. b= 与 java.util.Base64 基本解码器一致：末尾分组可以省略填充，但至少 2 个字符；带填充时数量必须正确且只能在末尾；解码结果不能为空
 */
const NODE_ID_PATTERN =
  /^(ns=\d{1,5};|nsu=[^;\s](?:[^;]*[^;\s])?;)?(i=\d{1,10}|s=.+|g=[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}|b=(?=.)(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}(?:==)?|[A-Za-z0-9+/]{3}=?)?)$/;

/** 校验 NodeId */
function isNodeIdValid(nodeId: string) {
  const nsMatched = /^ns=(\d+);/.exec(nodeId);
  const numericMatched = /(?:^|;)i=(\d+)$/.exec(nodeId);
  return (
    NODE_ID_PATTERN.test(nodeId) &&
    !(nsMatched && Number(nsMatched[1]) > 65_535) &&
    !(numericMatched && Number(numericMatched[1]) > 4_294_967_295)
  );
}

/** 选中的物模型属性是否为读写：只有读写属性的点位才能开启可写 */
function isWritableAllowed(thingModelId?: number) {
  const thingModel = propertyList.value.find(
    (item) => item.id === thingModelId,
  );
  return (
    thingModel?.property?.accessMode ===
    IoTThingModelAccessModeEnum.READ_WRITE.value
  );
}

/** 表单 Schema */
function useFormSchema(): VbenFormSchema[] {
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
      fieldName: 'thingModelId',
      label: '物模型属性',
      component: 'Select',
      componentProps: {
        placeholder: '请选择物模型属性',
        showSearch: true,
        filterOption(input: string, option: any) {
          return option.label.toLowerCase().includes(input.toLowerCase());
        },
      },
      dependencies: {
        triggerFields: [''],
        componentProps: () => ({
          options: propertyList.value.map((item) => ({
            value: item.id,
            label: `${item.name} (${item.identifier})`,
          })),
        }),
      },
      rules: 'required',
    },
    {
      fieldName: 'nodeId',
      label: 'NodeId',
      component: 'Input',
      componentProps: {
        class: 'font-mono',
        placeholder: '例如：nsu=urn:plc:line1;s=Line1.Temperature',
        maxLength: 512,
      },
      help: '格式：[nsu=命名空间 URI; | ns=索引;] + i=数字 | s=字符串 | g=GUID | b=Base64；推荐 nsu= 写法',
      description: () =>
        formApi.form.values?.nodeId?.startsWith('ns=')
          ? h(
              'span',
              { class: 'text-orange-500' },
              'ns= 索引可能随服务端重启、命名空间顺序变化而指向其它命名空间，建议改为 nsu= 写法',
            )
          : '',
      rules: z
        .string()
        .min(1, '请输入 NodeId')
        .refine(
          isNodeIdValid,
          'NodeId 格式不正确，例如：nsu=urn:plc;s=Tag1、ns=2;i=1001',
        ),
    },
    {
      fieldName: 'collectMode',
      label: '采集方式',
      component: 'RadioGroup',
      componentProps: {
        options: OpcUaCollectModeOptions,
      },
      rules: 'required',
      defaultValue: OpcUaCollectModeEnum.SUBSCRIBE,
    },
    {
      fieldName: 'collectInterval',
      label: '采集间隔(ms)',
      component: 'InputNumber',
      componentProps: {
        class: '!w-full',
        placeholder: '请输入采集间隔',
        min: 100,
        max: 86_400_000,
        step: 1000,
      },
      help: '轮询：每隔该间隔 Read 一次；订阅：作为发布间隔和采样间隔，值变化时上报',
      rules: z.number({ message: '请输入采集间隔' }).min(100).max(86_400_000),
      defaultValue: 1000,
    },
    {
      fieldName: 'writable',
      label: '是否可写',
      component: 'Switch',
      help: '开启后允许属性设置（thing.property.set）写入该节点的 Value；需要物模型属性为读写，网关还会校验节点的数据类型和访问级别',
      dependencies: {
        triggerFields: ['thingModelId', 'writable'],
        // 已开启但物模型属性变为只读时（历史数据）仍可关闭，只禁止开启
        componentProps: (values) => ({
          disabled: !isWritableAllowed(values.thingModelId) && !values.writable,
        }),
      },
      suffix: () =>
        formApi.form.values?.thingModelId &&
        !isWritableAllowed(formApi.form.values.thingModelId)
          ? h(
              'span',
              { class: 'text-xs text-gray-400' },
              '物模型属性为只读，不能开启',
            )
          : '',
      defaultValue: false,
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
      rules: z.number().default(CommonStatusEnum.ENABLE),
    },
  ];
}

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-2',
    labelWidth: 120,
  },
  layout: 'horizontal',
  schema: useFormSchema(),
  showDefaultActions: false,
  handleValuesChange: async (values, changedFields) => {
    // 物模型属性不可写（只读、已删除或未选择）时关闭可写，编辑回填同样会触发
    if (
      changedFields.includes('thingModelId') &&
      values.writable &&
      !isWritableAllowed(values.thingModelId)
    ) {
      await formApi.setFieldValue('writable', false);
    }
  },
});

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    // 校验表单
    const { valid } = await formApi.validate();
    if (!valid) {
      return;
    }
    modalApi.lock();
    try {
      // 提交请求：可写只在物模型属性为读写时提交 true
      const values =
        (await formApi.getValues()) as IotDeviceOpcUaPointSaveReqVO;
      const data: IotDeviceOpcUaPointSaveReqVO = {
        id: values.id,
        deviceId: deviceId.value,
        thingModelId: values.thingModelId,
        nodeId: values.nodeId,
        collectMode: values.collectMode,
        collectInterval: values.collectInterval,
        writable: isWritableAllowed(values.thingModelId) && !!values.writable,
        status: values.status,
      };
      await (formData.value?.id
        ? updateDeviceOpcUaPoint(data)
        : createDeviceOpcUaPoint(data));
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
    const data = modalApi.getData() as {
      deviceId: number;
      id?: number;
      thingModelList: IotThingModelRespVO[];
    };
    if (!data) {
      return;
    }
    deviceId.value = data.deviceId;
    thingModelList.value = data.thingModelList;
    if (!data.id) {
      return;
    }
    modalApi.lock();
    try {
      const point = await getDeviceOpcUaPoint(data.id);
      if (!point) {
        message.warning('记录不存在或已删除');
        await modalApi.close();
        return;
      }
      formData.value = point;
      // 设置到 values
      await formApi.setValues(formData.value);
    } catch {
      await modalApi.close();
    } finally {
      modalApi.unlock();
    }
  },
});
</script>

<template>
  <Modal :title="title" class="w-[640px]">
    <Form class="mx-4" />
  </Modal>
</template>
