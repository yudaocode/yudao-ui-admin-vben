<script lang="ts" setup>
import type { Ref } from 'vue';

import type { IotDataSinkTopicConfig } from '#/api/iot/rule/data/sink';

import { computed, onMounted } from 'vue';

import { IotDataSinkTypeEnum } from '@vben/constants';
import { IconifyIcon } from '@vben/icons';
import { isEmpty } from '@vben/utils';

import { useClipboard, useVModel } from '@vueuse/core';
import {
  Button,
  FormItem,
  Input,
  message,
  SpaceAddon,
  SpaceCompact,
  Tooltip,
} from 'antdv-next';

import { ProductSelect } from '#/views/iot/product/product/components';

const props = defineProps<{ modelValue: any }>();
const emit = defineEmits<{ 'update:modelValue': [value: any] }>();
const config = useVModel(
  props,
  'modelValue',
  emit,
) as Ref<IotDataSinkTopicConfig>;

const { copy } = useClipboard({ legacy: true });

const topicPrefix = computed(
  () => `/broadcast/${config.value.productId || '{productId}'}/`,
); // Topic 前缀：由所属产品决定，不能修改

/** 复制完整 Topic */
async function handleCopy() {
  await copy(`${topicPrefix.value}${config.value.topicSuffix}`);
  message.success('复制成功');
}

/** 初始化默认配置 */
onMounted(() => {
  if (!isEmpty(config.value)) {
    return;
  }
  config.value = {
    type: `${IotDataSinkTypeEnum.TOPIC}`,
    productId: undefined,
    topicSuffix: '',
  };
});
</script>

<template>
  <FormItem
    :name="['config', 'productId']"
    :rules="[
      { required: true, message: '所属产品不能为空', trigger: 'change' },
    ]"
    label="所属产品"
  >
    <ProductSelect
      v-model="config.productId"
      placeholder="请选择 Topic 所属产品"
    />
  </FormItem>
  <FormItem
    :name="['config', 'topicSuffix']"
    :rules="[
      { required: true, message: 'Topic 后缀不能为空', trigger: 'blur' },
      {
        max: 128,
        message: 'Topic 后缀长度不能超过 128 个字符',
        trigger: 'blur',
      },
      {
        pattern: /^[A-Za-z0-9_.-]+(\/[A-Za-z0-9_.-]+)*$/,
        message:
          'Topic 后缀只允许字母、数字、下划线、中划线、点，多级之间使用 / 分隔',
        trigger: 'blur',
      },
    ]"
    label="Topic"
  >
    <SpaceCompact block>
      <SpaceAddon class="whitespace-nowrap">{{ topicPrefix }}</SpaceAddon>
      <Input
        v-model:value="config.topicSuffix"
        placeholder="请输入后缀，如：env/temperature"
      >
        <template #suffix>
          <Tooltip
            title="同租户的 MQTT、EMQX 设备订阅后就能收到。平台不补发离线期间的消息。"
            :trigger="['hover', 'focus']"
          >
            <span
              aria-label="Topic 说明"
              class="inline-flex cursor-help text-muted-foreground"
              tabindex="0"
              @click.stop
            >
              <!-- 阻止输入框抢走焦点，否则移动端点开后会立即关闭 -->
              <IconifyIcon icon="ep:question-filled" />
            </span>
          </Tooltip>
        </template>
      </Input>
      <Button
        :disabled="!config.productId || !config.topicSuffix"
        @click="handleCopy"
      >
        复制
      </Button>
    </SpaceCompact>
  </FormItem>
</template>
