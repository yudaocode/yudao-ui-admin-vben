<script lang="ts" setup>
import type { AiImageDrawReqVO, AiImageRespVO } from '#/api/ai1/creation/image';
import type { AiModelRespVO } from '#/api/ai1/model';
import type { ImageModelCapability } from '#/views/ai1/creation/image/constants';

import { computed, ref } from 'vue';

import { AiImageInputRoleEnum, ImageHotWords } from '@vben/constants';
import { IconifyIcon } from '@vben/icons';

import {
  Alert,
  Button,
  Collapse,
  CollapsePanel,
  Descriptions,
  DescriptionsItem,
  Form,
  FormItem,
  InputNumber,
  message,
  RadioButton,
  RadioGroup,
  Select,
  Tag,
  Textarea,
  Tooltip,
} from 'ant-design-vue';

import { drawImage, optimizePrompt } from '#/api/ai1/creation/image';
import { ImageUpload } from '#/components/upload';
import { getSizeRatio, parseSize } from '#/views/ai1/creation/image/constants';

/** AI 绘图：通用模型、Seedream 的创作表单（字段按模型能力常量显示） */
defineOptions({ name: 'AiImageDrawForm' });

const props = defineProps<{
  capability: ImageModelCapability;
  model: AiModelRespVO;
}>();
const emit = defineEmits<{
  submitted: [];
}>();

const NEGATIVE_PROMPT_MAX = 2000; // 与 AiImageDrawReqVO.negativePrompt 上限一致

/** 表单的初始值：取模型能力的第一项、高级参数的默认值 */
function buildInitialFormData() {
  const data: Record<string, any> = {
    prompt: '',
    negativePrompt: '',
    referenceImageUrls: [] as string[],
    size: props.capability.sizes?.[0],
    width: undefined as number | undefined,
    height: undefined as number | undefined,
    sizeLevel: props.capability.tiers?.[0],
    quality: props.capability.qualities?.[0],
  };
  props.capability.advanced?.forEach((field) => {
    data[field.key] = field.default;
  });
  const size = data.size;
  if (size) {
    Object.assign(data, parseSize(size));
  }
  return data;
}
const formData = ref<Record<string, any>>(buildInitialFormData());
const customSize = ref(false); // 是否自定义宽高
const uploadKey = ref(0); // 回填时重建参考图上传组件，避免上一次未完成的上传写入新表单

const acceptText = computed(() =>
  (props.capability.reference.accept || []).join(' / '),
);

/** 选项块的样式：选中时高亮 */
function getChipClass(active: boolean) {
  return active
    ? 'border-primary bg-primary/5'
    : 'border-border hover:border-primary';
}

/** 尺寸对应的比例文案 */
function getRatioText(size: string) {
  const { width, height } = parseSize(size);
  return getSizeRatio(width, height);
}

/** 参考图：单张上传时组件返回字符串，统一为数组 */
function getReferenceImageUrls(): string[] {
  const value: string | string[] = formData.value.referenceImageUrls;
  if (!value) {
    return [];
  }
  return (Array.isArray(value) ? value : [value]).filter(Boolean);
}

/** 选择尺寸 */
function handleSizeClick(size: string) {
  customSize.value = false;
  formData.value.size = size;
  Object.assign(formData.value, parseSize(size));
}

/** 自定义宽高：失焦时按步长取整 */
function handleCustomSizeBlur(field: 'height' | 'width') {
  const custom = props.capability.custom;
  const value = formData.value[field];
  if (!custom || !value) {
    return;
  }
  const rounded = Math.round(value / custom.step) * custom.step;
  formData.value[field] = Math.min(custom.max, Math.max(custom.min, rounded));
}

/** 随机热词 */
function handleRandomHotWord() {
  formData.value.prompt =
    ImageHotWords[Math.floor(Math.random() * ImageHotWords.length)];
}

const optimizing = ref(false);
/** 生成专业绘画指令 */
async function handleOptimizePrompt() {
  if (!formData.value.prompt?.trim()) {
    message.warning('请先输入画面描述');
    return;
  }
  optimizing.value = true;
  try {
    const prompt = await optimizePrompt(formData.value.prompt);
    formData.value.prompt = prompt.slice(0, props.capability.promptMax);
  } finally {
    optimizing.value = false;
  }
}

const submitting = ref(false);
/** 提交 */
async function handleSubmit() {
  const data = formData.value;
  if (!data.prompt?.trim()) {
    message.warning('请输入画面描述');
    return;
  }
  if (customSize.value && (!data.width || !data.height)) {
    message.warning('请输入宽高');
    return;
  }
  const capability = props.capability;
  const isTier = capability.sizeMode === 'tier';
  const reqVO: AiImageDrawReqVO = {
    modelId: props.model.id,
    prompt: data.prompt,
    negativePrompt: capability.negativePrompt
      ? data.negativePrompt || undefined
      : undefined,
    referenceImageUrls:
      capability.reference.max > 0 ? getReferenceImageUrls() : undefined,
    width: isTier ? undefined : data.width,
    height: isTier ? undefined : data.height,
    sizeLevel: isTier ? data.sizeLevel : undefined,
    aspectRatio: isTier ? undefined : getSizeRatio(data.width, data.height),
    quality: capability.qualities?.length ? data.quality : undefined,
  };
  capability.advanced?.forEach((field) => {
    const value = data[field.key];
    (reqVO as Record<string, any>)[field.key] =
      value === '' || value === null ? undefined : value;
  });
  submitting.value = true;
  try {
    await drawImage(reqVO);
    message.success('已提交，生成结果见右侧我的作品');
    emit('submitted');
  } finally {
    submitting.value = false;
  }
}

/** 重新生成：回填参数；不在当前模型能力内的值不回填 */
function setValues(image: AiImageRespVO) {
  const capability = props.capability;
  const data = buildInitialFormData();
  uploadKey.value++;
  data.prompt = image.prompt;
  if (capability.negativePrompt) {
    data.negativePrompt = image.negativePrompt || '';
  }
  if (capability.reference.max > 0) {
    data.referenceImageUrls = (image.inputImages || [])
      .filter((item) => item.role === AiImageInputRoleEnum.REFERENCE)
      .map((item) => item.url)
      .slice(0, capability.reference.max);
  }
  if (capability.sizeMode === 'tier') {
    const size = image.seedreamOptions?.size;
    if (size && capability.tiers?.includes(size)) {
      data.sizeLevel = size;
    }
  } else if (image.width && image.height) {
    const size = `${image.width}x${image.height}`;
    if (capability.sizes?.includes(size)) {
      data.size = size;
      Object.assign(data, { width: image.width, height: image.height });
      customSize.value = false;
    } else if (capability.custom) {
      Object.assign(data, {
        size: undefined,
        width: image.width,
        height: image.height,
      });
      customSize.value = true;
    }
  }
  const options = image.options || {};
  if (options.quality && capability.qualities?.includes(options.quality)) {
    data.quality = options.quality;
  }
  capability.advanced?.forEach((field) => {
    if (options[field.key] !== undefined && options[field.key] !== null) {
      data[field.key] = options[field.key];
    }
  });
  formData.value = data;
}

defineExpose({ setValues });
</script>

<template>
  <div class="flex min-h-0 flex-1 flex-col">
    <!-- 参数区单独滚动；生成按钮在下方独占一行 -->
    <Form layout="vertical" class="min-h-0 flex-1 overflow-y-auto pr-1">
      <Alert
        v-if="capability.status?.legacy"
        :message="capability.status.legacy"
        type="warning"
        show-icon
        class="mb-3"
      />
      <!-- 提示词 -->
      <FormItem label="画面描述">
        <Textarea
          v-model:value="formData.prompt"
          :rows="5"
          :maxlength="capability.promptMax"
          show-count
          placeholder="例如：童话里的小屋应该是什么样子？"
        />
        <div class="mt-2 flex w-full flex-wrap items-center gap-1.5">
          <Button
            size="small"
            type="primary"
            ghost
            :loading="optimizing"
            @click="handleOptimizePrompt"
          >
            生成专业绘画指令
          </Button>
          <Button size="small" @click="handleRandomHotWord">随机热词</Button>
          <Tag
            v-for="hotWord in ImageHotWords"
            :key="hotWord"
            class="!mr-0 cursor-pointer"
            @click="formData.prompt = hotWord"
          >
            {{ hotWord }}
          </Tag>
        </div>
      </FormItem>
      <!-- 不希望出现的内容 -->
      <FormItem v-if="capability.negativePrompt" label="不希望出现的内容">
        <Textarea
          v-model:value="formData.negativePrompt"
          :rows="2"
          :maxlength="NEGATIVE_PROMPT_MAX"
          show-count
          placeholder="例如：文字、水印、模糊"
        />
      </FormItem>
      <!-- 参考图 -->
      <FormItem
        v-if="capability.reference.max > 0"
        :label="`参考图（最多 ${capability.reference.max} 张）`"
      >
        <ImageUpload
          :key="uploadKey"
          v-model:value="formData.referenceImageUrls"
          :max-number="capability.reference.max"
          :max-size="capability.reference.maxMb"
          :accept="capability.reference.accept"
          :show-description="false"
          multiple
        />
        <div class="text-xs leading-[18px] text-gray-500">
          单张 ≤ {{ capability.reference.maxMb }} MB，{{ acceptText }}
        </div>
      </FormItem>
      <!-- 尺寸：固定尺寸 / 像素宽高 -->
      <FormItem v-if="capability.sizeMode !== 'tier'" label="尺寸">
        <div class="grid w-full grid-cols-3 gap-2">
          <div
            v-for="size in capability.sizes"
            :key="size"
            class="flex cursor-pointer flex-col items-center gap-0.5 rounded-md border border-solid px-1 py-2 leading-[18px]"
            :class="getChipClass(!customSize && formData.size === size)"
            @click="handleSizeClick(size)"
          >
            <span class="font-bold">{{ getRatioText(size) }}</span>
            <span class="text-xs text-gray-500">{{ size }}</span>
          </div>
          <div
            v-if="capability.custom"
            class="flex cursor-pointer flex-col items-center gap-0.5 rounded-md border border-solid px-1 py-2 leading-[18px]"
            :class="getChipClass(customSize)"
            @click="customSize = true"
          >
            <span class="font-bold">自定义</span>
            <span class="text-xs text-gray-500">
              {{ capability.custom.min }}–{{ capability.custom.max }}
            </span>
          </div>
        </div>
        <div
          v-if="customSize && capability.custom"
          class="mt-2 flex w-full items-center gap-2"
        >
          <InputNumber
            v-model:value="formData.width"
            :min="capability.custom.min"
            :max="capability.custom.max"
            :step="capability.custom.step"
            :precision="0"
            class="!w-[140px]"
            @blur="handleCustomSizeBlur('width')"
          />
          <span>×</span>
          <InputNumber
            v-model:value="formData.height"
            :min="capability.custom.min"
            :max="capability.custom.max"
            :step="capability.custom.step"
            :precision="0"
            class="!w-[140px]"
            @blur="handleCustomSizeBlur('height')"
          />
          <span class="text-xs text-gray-500">
            {{ capability.custom.step }} 的倍数
          </span>
        </div>
      </FormItem>
      <!-- 尺寸：档位（Seedream） -->
      <FormItem v-else>
        <template #label>
          <span class="inline-flex items-center gap-1">
            尺寸档位
            <Tooltip title="按档位提交，画面比例请在描述中说明">
              <IconifyIcon
                icon="lucide:circle-help"
                class="size-3.5 text-gray-400"
              />
            </Tooltip>
          </span>
        </template>
        <RadioGroup v-model:value="formData.sizeLevel" button-style="solid">
          <RadioButton
            v-for="tier in capability.tiers"
            :key="tier"
            :value="tier"
          >
            {{ tier }}
          </RadioButton>
        </RadioGroup>
      </FormItem>
      <!-- 画质 -->
      <FormItem v-if="capability.qualities?.length" label="画质">
        <RadioGroup v-model:value="formData.quality" button-style="solid">
          <RadioButton
            v-for="quality in capability.qualities"
            :key="quality"
            :value="quality"
          >
            {{ quality }}
          </RadioButton>
        </RadioGroup>
      </FormItem>
      <!-- 高级参数、固定参数 -->
      <Collapse
        v-if="capability.advanced?.length || capability.fixed?.length"
        class="mb-4"
      >
        <CollapsePanel
          v-if="capability.advanced?.length"
          key="advanced"
          header="高级参数"
        >
          <div class="grid grid-cols-2 gap-x-3">
            <FormItem
              v-for="field in capability.advanced"
              :key="field.key"
              :label="field.label"
            >
              <Select
                v-if="field.type === 'select'"
                v-model:value="formData[field.key]"
                :options="field.options"
                class="w-full"
              />
              <InputNumber
                v-else
                v-model:value="formData[field.key]"
                :min="field.min"
                :max="field.max"
                :step="field.step || 1"
                :placeholder="field.placeholder"
                class="!w-full"
              />
            </FormItem>
          </div>
        </CollapsePanel>
        <CollapsePanel
          v-if="capability.fixed?.length"
          key="fixed"
          header="固定参数与写法建议"
        >
          <Descriptions :column="1" size="small" bordered>
            <DescriptionsItem
              v-for="item in capability.fixed"
              :key="item.name"
              :label="item.name"
            >
              {{ item.value }}
              <span class="text-xs text-gray-500">（{{ item.note }}）</span>
            </DescriptionsItem>
          </Descriptions>
          <ul class="mb-0 mt-2 pl-[18px] text-xs leading-5 text-gray-500">
            <li v-for="item in capability.guide" :key="item">{{ item }}</li>
          </ul>
        </CollapsePanel>
      </Collapse>
    </Form>
    <!-- 生成按钮：在参数区下方独占一行，不随参数滚动 -->
    <div class="flex-shrink-0 pt-3">
      <Button
        type="primary"
        size="large"
        block
        :loading="submitting"
        @click="handleSubmit"
      >
        生成图片
      </Button>
    </div>
  </div>
</template>
