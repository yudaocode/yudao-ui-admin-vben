<!-- 数据目的新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance } from 'antdv-next';

import type { IotDataSinkSaveReqVO } from '#/api/iot/rule/data/sink';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import {
  CommonStatusEnum,
  DICT_TYPE,
  IotDataSinkTypeEnum,
} from '@vben/constants';
import { getIntDictOptions } from '@vben/hooks';

import {
  Form,
  FormItem,
  Input,
  message,
  Radio,
  RadioGroup,
  Select,
  TextArea,
} from 'antdv-next';

import {
  createDataSink,
  getDataSink,
  updateDataSink,
} from '#/api/iot/rule/data/sink';
import { $t } from '#/locales';

import DatabaseConfigForm from './config/database-config-form.vue';
import DeviceConfigForm from './config/device-config-form.vue';
import HttpConfigForm from './config/http-config-form.vue';
import KafkaMqConfigForm from './config/kafka-mq-config-form.vue';
import MqttConfigForm from './config/mqtt-config-form.vue';
import RabbitMqConfigForm from './config/rabbit-mq-config-form.vue';
import RedisStreamConfigForm from './config/redis-stream-config-form.vue';
import RocketMqConfigForm from './config/rocket-mq-config-form.vue';
import TcpConfigForm from './config/tcp-config-form.vue';
import TopicConfigForm from './config/topic-config-form.vue';
import WebSocketConfigForm from './config/websocket-config-form.vue';

const emit = defineEmits<{ success: [] }>();

const formRef = ref<FormInstance>();
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}数据目的`);
const formData = ref<IotDataSinkSaveReqVO>(buildEmptyFormData());

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    // 校验表单
    try {
      await formRef.value!.validate();
    } catch {
      return;
    }
    modalApi.lock();
    try {
      // 提交请求
      const data = { ...formData.value };
      await (data.id ? updateDataSink(data) : createDataSink(data));
      await modalApi.close();
      // 发送操作成功的事件
      emit('success');
      message.success($t('ui.actionMessage.operationSuccess'));
    } finally {
      modalApi.unlock();
    }
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      return;
    }
    formData.value = buildEmptyFormData();
    formRef.value?.clearValidate?.();
    const data = modalApi.getData() as { id?: number };
    if (!data?.id) {
      return;
    }
    modalApi.lock();
    try {
      formData.value = (await getDataSink(data.id)) as IotDataSinkSaveReqVO;
    } finally {
      modalApi.unlock();
    }
  },
});

/** 构造空白表单数据 */
function buildEmptyFormData(): IotDataSinkSaveReqVO {
  return {
    status: CommonStatusEnum.ENABLE,
    type: IotDataSinkTypeEnum.HTTP,
    config: {} as any,
  } as IotDataSinkSaveReqVO;
}

/** 类型切换时清空配置，子组件 onMounted 会按新类型重新初始化 */
function handleTypeChange(type: number) {
  formData.value.type = type;
  formData.value.config = {} as any;
}
</script>

<template>
  <Modal :title="title" class="w-3/5">
    <Form
      ref="formRef"
      :label-col="{ span: 5 }"
      :model="formData"
      :wrapper-col="{ span: 18 }"
      class="mx-4"
    >
      <FormItem
        :rules="[
          { required: true, message: '目的名称不能为空', trigger: 'blur' },
        ]"
        label="目的名称"
        name="name"
      >
        <Input v-model:value="formData.name" placeholder="请输入目的名称" />
      </FormItem>
      <FormItem label="目的描述" name="description">
        <TextArea
          v-model:value="formData.description"
          placeholder="请输入目的描述"
          :rows="3"
        />
      </FormItem>
      <FormItem
        :rules="[
          { required: true, message: '目的类型不能为空', trigger: 'change' },
        ]"
        label="目的类型"
        name="type"
      >
        <Select
          :value="formData.type"
          :options="getIntDictOptions(DICT_TYPE.IOT_DATA_SINK_TYPE_ENUM) as any"
          placeholder="请选择目的类型"
          @change="(value: any) => handleTypeChange(value as number)"
        />
      </FormItem>
      <!-- 配置项：按目的类型分支 -->
      <HttpConfigForm
        v-if="formData.type === IotDataSinkTypeEnum.HTTP"
        v-model="formData.config"
      />
      <TcpConfigForm
        v-if="formData.type === IotDataSinkTypeEnum.TCP"
        v-model="formData.config"
      />
      <WebSocketConfigForm
        v-if="formData.type === IotDataSinkTypeEnum.WEBSOCKET"
        v-model="formData.config"
      />
      <MqttConfigForm
        v-if="formData.type === IotDataSinkTypeEnum.MQTT"
        v-model="formData.config"
      />
      <DatabaseConfigForm
        v-if="formData.type === IotDataSinkTypeEnum.DATABASE"
        v-model="formData.config"
      />
      <RocketMqConfigForm
        v-if="formData.type === IotDataSinkTypeEnum.ROCKETMQ"
        v-model="formData.config"
      />
      <KafkaMqConfigForm
        v-if="formData.type === IotDataSinkTypeEnum.KAFKA"
        v-model="formData.config"
      />
      <RabbitMqConfigForm
        v-if="formData.type === IotDataSinkTypeEnum.RABBITMQ"
        v-model="formData.config"
      />
      <RedisStreamConfigForm
        v-if="formData.type === IotDataSinkTypeEnum.REDIS_STREAM"
        v-model="formData.config"
      />
      <DeviceConfigForm
        v-if="formData.type === IotDataSinkTypeEnum.DEVICE"
        v-model="formData.config"
      />
      <TopicConfigForm
        v-if="formData.type === IotDataSinkTypeEnum.TOPIC"
        v-model="formData.config"
      />
      <FormItem
        :rules="[
          { required: true, message: '目的状态不能为空', trigger: 'change' },
        ]"
        label="目的状态"
        name="status"
      >
        <RadioGroup v-model:value="formData.status">
          <Radio
            v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)"
            :key="String(dict.value)"
            :value="dict.value"
          >
            {{ dict.label }}
          </Radio>
        </RadioGroup>
      </FormItem>
    </Form>
  </Modal>
</template>
