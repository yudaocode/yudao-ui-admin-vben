<!-- AI 模型选择器 -->
<script lang="ts" setup>
import type { AiModelRespVO } from '#/api/ai/model';

import { computed, ref, watch } from 'vue';

import { DICT_TYPE } from '@vben/constants';
import { getDictLabel } from '@vben/hooks';
import { IconifyIcon } from '@vben/icons';

import { Avatar, Select } from 'antdv-next';

import { getSimpleModelList } from '#/api/ai/model';

defineOptions({ name: 'AiModelSelect', inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    options?: AiModelRespVO[]; // 父级已加载的模型列表，传入后（含空数组）原样展示，不再查询
    placeholder?: string;
    platform?: string; // 模型平台，参见 AiPlatformEnum
    providerId?: number; // 模型供应商编号，传入时只展示该供应商的模型
    showPlatform?: boolean; // 是否在选项右侧展示模型平台
    type?: number; // 模型类型，参见 AiModelTypeEnum
  }>(),
  {
    options: undefined,
    placeholder: '请选择模型',
    platform: undefined,
    providerId: undefined,
    showPlatform: false,
    type: undefined,
  },
);

const emit = defineEmits<{
  loaded: [list: AiModelRespVO[]];
}>();

const modelValue = defineModel<number>(); // 选中的模型编号

const loadedList = ref<AiModelRespVO[]>([]); // 未传 options 时查询的模型
const list = computed(() => props.options ?? loadedList.value);
const selectOptions = computed(() =>
  list.value.map((item) => ({ label: item.name, value: item.id, item })),
); // 下拉选项：optionRender 通过 item 读取图标、描述

/** 加载模型列表 */
async function getList() {
  if (props.options) {
    return;
  }
  const models = await getSimpleModelList(props.type, props.platform);
  loadedList.value = props.providerId
    ? models.filter((item) => item.providerId === props.providerId)
    : models;
  emit('loaded', loadedList.value);
}

/** 按名称过滤：选中项展示用的 label 为图标 + 名称，这里按模型名称匹配 */
function filterOption(input: string, option: any) {
  const model = list.value.find((item) => item.id === option?.value);
  return String(model?.name ?? '')
    .toLowerCase()
    .includes(input.toLowerCase());
}

/** 选中项展示：按编号找到模型，用于渲染图标前缀 */
function findModel(value: unknown) {
  return list.value.find((item) => item.id === value);
}

/** 格式化选中值 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : modelValue.value;
  return list.value.find((item) => item.id === id)?.name ?? '';
}

watch(() => [props.type, props.platform, props.providerId], getList, {
  immediate: true,
});

/** 供父组件获取选项的显示文本 */
defineExpose({ format });
</script>

<template>
  <Select
    v-bind="$attrs"
    v-model:value="modelValue"
    :placeholder="placeholder"
    :options="selectOptions"
    :show-search="{ filterOption }"
  >
    <!-- 选中项展示：模型图标作为名称前缀，保留 Select 默认的下拉箭头 -->
    <template #labelRender="{ label, value }">
      <span
        v-if="findModel(value)"
        class="inline-flex max-w-full items-center gap-1.5 align-middle"
      >
        <!-- 模型图标多为透明底 SVG：去掉默认灰底；缺图时 CPU 用主题色 -->
        <Avatar
          :size="18"
          shape="square"
          :src="findModel(value)?.iconUrl || undefined"
          class="flex-shrink-0 !bg-transparent !text-primary"
        >
          <template #icon>
            <IconifyIcon
              icon="lucide:cpu"
              class="inline-block size-3.5 align-[-0.125em]"
            />
          </template>
        </Avatar>
        <span class="truncate">{{ findModel(value)?.name }}</span>
      </span>
      <span v-else>{{ label }}</span>
    </template>
    <template #optionRender="{ option }">
      <div class="flex items-center gap-2 overflow-hidden">
        <Avatar
          :size="24"
          shape="square"
          :src="option.data.item.iconUrl || undefined"
          class="flex-shrink-0 !bg-transparent !text-primary"
        >
          <template #icon>
            <IconifyIcon
              icon="lucide:cpu"
              class="inline-block size-4 align-[-0.125em]"
            />
          </template>
        </Avatar>
        <div class="min-w-0 flex-1 overflow-hidden">
          <div class="flex items-center gap-2 leading-[18px]">
            <span class="truncate">{{ option.data.item.name }}</span>
            <span
              v-if="showPlatform"
              class="ml-auto flex-shrink-0 text-xs text-muted-foreground"
            >
              {{
                getDictLabel(
                  DICT_TYPE.AI_PLATFORM,
                  option.data.item.platform,
                ) || option.data.item.platform
              }}
            </span>
          </div>
          <div
            v-if="option.data.item.description"
            class="truncate text-xs leading-4 text-muted-foreground"
            :title="option.data.item.description"
          >
            {{ option.data.item.description }}
          </div>
        </div>
      </div>
    </template>
  </Select>
</template>
