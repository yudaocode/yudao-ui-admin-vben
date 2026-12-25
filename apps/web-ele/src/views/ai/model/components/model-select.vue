<!-- AI 模型选择器 -->
<script lang="ts" setup>
import type { AiModelRespVO } from '#/api/ai/model';

import { computed, ref, watch } from 'vue';

import { DICT_TYPE } from '@vben/constants';
import { getDictLabel } from '@vben/hooks';
import { IconifyIcon } from '@vben/icons';

import { ElAvatar, ElOption, ElSelect } from 'element-plus';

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
const selectedModel = computed(() =>
  list.value.find((item) => item.id === modelValue.value),
);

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
  <ElSelect
    v-bind="$attrs"
    v-model="modelValue"
    :placeholder="placeholder"
    filterable
  >
    <template v-if="selectedModel" #prefix>
      <!-- 模型图标多为透明底 SVG：去掉默认灰底，contain 不裁切；缺图时 CPU 用主题色 -->
      <ElAvatar
        :size="18"
        shape="square"
        fit="contain"
        :src="selectedModel.iconUrl || undefined"
        class="flex-shrink-0 !bg-transparent !text-primary"
      >
        <IconifyIcon icon="lucide:cpu" class="size-3.5" />
      </ElAvatar>
    </template>
    <!-- 带简介的选项为两行，放开默认的单行高度 -->
    <ElOption
      v-for="item in list"
      :key="item.id"
      :label="item.name"
      :value="item.id"
      class="!h-auto !min-h-[34px] !py-1"
    >
      <div class="flex items-center gap-2 overflow-hidden">
        <ElAvatar
          :size="24"
          shape="square"
          fit="contain"
          :src="item.iconUrl || undefined"
          class="flex-shrink-0 !bg-transparent !text-primary"
        >
          <IconifyIcon icon="lucide:cpu" class="size-4" />
        </ElAvatar>
        <div class="min-w-0 flex-1 overflow-hidden">
          <div class="flex items-center gap-2 leading-[18px]">
            <span class="truncate">{{ item.name }}</span>
            <span
              v-if="showPlatform"
              class="ml-auto flex-shrink-0 text-xs text-muted-foreground"
            >
              {{
                getDictLabel(DICT_TYPE.AI_PLATFORM, item.platform) ||
                item.platform
              }}
            </span>
          </div>
          <div
            v-if="item.description"
            class="truncate text-xs leading-4 text-muted-foreground"
            :title="item.description"
          >
            {{ item.description }}
          </div>
        </div>
      </div>
    </ElOption>
  </ElSelect>
</template>
