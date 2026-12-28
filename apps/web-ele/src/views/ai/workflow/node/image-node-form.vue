<!-- AI 工作流：生图节点配置。参数与画图页一致（通用模型、Seedream、Midjourney），运行时按画图页的请求校验 -->
<script lang="ts" setup>
import type { AiModelRespVO } from '#/api/ai/model';

import { computed, onMounted, ref } from 'vue';

import {
  AiImageModeEnum,
  AiImagePlatformEnum,
  AiModelTypeEnum,
} from '@vben/constants';
import { IconifyIcon } from '@vben/icons';

import {
  ElButton,
  ElForm,
  ElFormItem,
  ElInput,
  ElInputNumber,
  ElOption,
  ElRadioButton,
  ElRadioGroup,
  ElSelect,
} from 'element-plus';

import { getSimpleModelList } from '#/api/ai/model';
import {
  getImageModelCapability,
  getMjVersion,
  getMjVersionByFlag,
  isImagePlatform,
  MJ_DEFAULT_VERSION,
  MJ_RATIOS,
  MJ_VERSIONS,
  parseSize,
} from '#/views/ai/utils';
import { WORKFLOW_IMAGE_MIDJOURNEY_MODES } from '#/views/ai/workflow/utils';

import NodeReferenceTags from './node-reference-tags.vue';

defineOptions({ name: 'AiWorkflowImageNodeForm' });

defineProps<{
  references: string[]; // 可引用变量
}>();

const emit = defineEmits<{
  resourceName: [id: number, name: string]; // 选择了模型：用于画布的节点摘要
}>();

const config = defineModel<Record<string, any>>('config', { required: true });

const MJ_MODE_CONSISTENCY = AiImageModeEnum.MIDJOURNEY_CONSISTENCY;
const MJ_REFERENCE_MAX = 5; // MJ 图生图的参考图上限，与画图页一致

/** 模型下拉项：未登记、已下线的模型不可选 */
interface ModelItem {
  model: AiModelRespVO;
  disabledReason?: string;
}
const modelItems = ref<ModelItem[]>([]);
const modelLoading = ref(false);

const modelOptions = computed(() =>
  modelItems.value.map((item) => ({
    value: item.model.id,
    label: item.model.name,
    hint: item.disabledReason || item.model.platform,
    disabled: !!item.disabledReason,
  })),
); // 模型下拉选项

const selectedModel = computed(
  () =>
    modelItems.value.find((item) => item.model.id === config.value.modelId)
      ?.model,
);
const isMidjourney = computed(
  () => selectedModel.value?.platform === AiImagePlatformEnum.MIDJOURNEY,
);
const capability = computed(() =>
  selectedModel.value && !isMidjourney.value
    ? getImageModelCapability(
        selectedModel.value.platform,
        selectedModel.value.model,
      )
    : null,
); // 通用模型、Seedream 的能力；MJ 或未选择时为空
const mjVersion = computed(() =>
  isMidjourney.value ? getMjVersionByFlag(config.value.version) : undefined,
);
const referenceMax = computed(() => {
  if (isMidjourney.value) {
    return config.value.mode === AiImageModeEnum.MIDJOURNEY_IMAGE
      ? MJ_REFERENCE_MAX
      : 0;
  }
  return capability.value?.reference.max || 0;
}); // 参考图上限：MJ 只有图生图可用

const size = computed({
  get: () =>
    config.value.width && config.value.height
      ? `${config.value.width}x${config.value.height}`
      : undefined,
  set: (value?: string) => {
    if (value) {
      Object.assign(config.value, parseSize(value));
    }
  },
}); // 尺寸：宽x高，与 width、height 双向同步

type FocusedField =
  | 'crefUrl'
  | 'negativePrompt'
  | 'prompt'
  | 'srefUrl'
  | number;
const focused = ref<FocusedField>('prompt'); // 最近编辑的输入框；数字为参考图下标

/** 切换模型：按模型类型重置参数，保留提示词与超时，并回传名称 */
function handleModelChange() {
  if (selectedModel.value) {
    emit('resourceName', selectedModel.value.id, selectedModel.value.name);
  }
  const keep = {
    modelId: config.value.modelId,
    prompt: config.value.prompt || '',
    timeoutSeconds: config.value.timeoutSeconds,
  };
  Object.keys(config.value).forEach((key) =>
    Reflect.deleteProperty(config.value, key),
  );
  Object.assign(config.value, keep, { referenceImageUrls: [] });
  if (isMidjourney.value) {
    Object.assign(config.value, {
      mode: AiImageModeEnum.MIDJOURNEY_IMAGINE,
      version: getMjVersion(MJ_DEFAULT_VERSION).flag,
      aspectRatio: '1:1',
    });
    return;
  }
  const current = capability.value;
  if (!current) {
    return;
  }
  if (current.sizeMode === 'tier') {
    config.value.sizeLevel = current.tiers?.[0];
  } else if (current.sizes?.length) {
    Object.assign(config.value, parseSize(current.sizes[0]!));
  }
  if (current.qualities?.length) {
    config.value.quality = current.qualities[0];
  }
}

/** 切换 MJ 版本：清除新版本不支持的参数 */
function handleVersionChange() {
  const version = mjVersion.value;
  if (!version?.quality.includes(config.value.quality)) {
    delete config.value.quality;
  }
  if (!version?.cref) {
    delete config.value.crefUrl;
  }
  if (!version?.sref) {
    delete config.value.srefUrl;
  }
}

/** 添加参考图 */
function handleAddReference() {
  if (!Array.isArray(config.value.referenceImageUrls)) {
    config.value.referenceImageUrls = [];
  }
  config.value.referenceImageUrls.push('');
  focused.value = config.value.referenceImageUrls.length - 1;
}

/** 点击变量：追加到最近编辑的输入框 */
function handleInsert(reference: string) {
  const key = focused.value;
  if (typeof key === 'number') {
    const urls = config.value.referenceImageUrls || [];
    if (key < urls.length) {
      urls[key] = (urls[key] || '') + reference;
    }
    return;
  }
  config.value[key] = (config.value[key] || '') + reference;
}

/** 初始化 */
onMounted(async () => {
  modelLoading.value = true;
  try {
    const models = await getSimpleModelList(AiModelTypeEnum.IMAGE);
    modelItems.value = models
      .filter((model) => isImagePlatform(model.platform))
      .map((model) => {
        if (model.platform === AiImagePlatformEnum.MIDJOURNEY) {
          return {
            model,
          };
        }
        const current = getImageModelCapability(model.platform, model.model);
        return {
          model,
          disabledReason: current ? current.status?.blocked : '未登记，不可用',
        };
      });
  } finally {
    modelLoading.value = false;
  }
});
</script>

<template>
  <ElForm label-position="top">
    <ElFormItem label="图片模型" required>
      <ElSelect
        v-model="config.modelId"
        class="w-full"
        placeholder="请选择图片模型"
        filterable
        :loading="modelLoading"
        @change="handleModelChange"
      >
        <ElOption
          v-for="item in modelOptions"
          :key="item.value"
          :label="item.label"
          :value="item.value"
          :disabled="item.disabled"
        >
          <span>{{ item.label }}</span>
          <span class="text-muted-foreground ml-2 text-xs">
            {{ item.hint }}
          </span>
        </ElOption>
      </ElSelect>
    </ElFormItem>

    <ElFormItem label="提示词" required>
      <ElInput
        type="textarea"
        v-model="config.prompt"
        :rows="5"
        placeholder="例如：{{llm_1.text}}，插画风格"
        @focus="focused = 'prompt'"
      />
    </ElFormItem>
    <ElFormItem
      v-if="isMidjourney || capability?.negativePrompt"
      label="不希望出现的内容"
    >
      <ElInput
        type="textarea"
        v-model="config.negativePrompt"
        :rows="2"
        @focus="focused = 'negativePrompt'"
      />
    </ElFormItem>

    <!-- Midjourney：生成方式、版本、比例、参考图 -->
    <template v-if="isMidjourney">
      <ElFormItem label="生成方式">
        <ElRadioGroup v-model="config.mode">
          <ElRadioButton
            v-for="item in WORKFLOW_IMAGE_MIDJOURNEY_MODES"
            :key="item.value"
            :value="item.value"
          >
            {{ item.label }}
          </ElRadioButton>
        </ElRadioGroup>
      </ElFormItem>
      <ElFormItem label="版本" required>
        <ElSelect
          v-model="config.version"
          class="w-full"
          :options="
            MJ_VERSIONS.map((item) => ({
              value: item.flag,
              label: `${item.name}（${item.flag}）`,
            }))
          "
          @change="handleVersionChange"
        />
      </ElFormItem>
      <ElFormItem label="比例" required>
        <ElRadioGroup v-model="config.aspectRatio" size="small">
          <ElRadioButton v-for="ratio in MJ_RATIOS" :key="ratio" :value="ratio">
            {{ ratio }}
          </ElRadioButton>
        </ElRadioGroup>
      </ElFormItem>
      <ElFormItem v-if="mjVersion?.quality.length" label="画质（--q）">
        <ElSelect
          v-model="config.quality"
          class="w-full"
          clearable
          placeholder="默认"
          :options="
            mjVersion.quality.map((item) => ({ label: item, value: item }))
          "
        />
      </ElFormItem>
      <template v-if="config.mode === MJ_MODE_CONSISTENCY">
        <ElFormItem v-if="mjVersion?.cref" label="角色参考图（--cref）">
          <ElInput
            v-model="config.crefUrl"
            placeholder="图片地址或引用"
            @focus="focused = 'crefUrl'"
          />
        </ElFormItem>
        <ElFormItem v-if="mjVersion?.sref" label="风格参考图（--sref）">
          <ElInput
            v-model="config.srefUrl"
            placeholder="图片地址或引用"
            @focus="focused = 'srefUrl'"
          />
        </ElFormItem>
      </template>
    </template>

    <!-- 通用模型、Seedream：尺寸、画质 -->
    <template v-else-if="capability">
      <ElFormItem v-if="capability.sizeMode === 'tier'" label="尺寸档位">
        <ElSelect
          v-model="config.sizeLevel"
          class="w-full"
          :options="
            (capability.tiers || []).map((tier) => ({
              label: tier,
              value: tier,
            }))
          "
        />
      </ElFormItem>
      <ElFormItem v-else label="尺寸">
        <ElSelect
          v-model="size"
          class="w-full"
          :options="
            (capability.sizes || []).map((item) => ({
              label: item,
              value: item,
            }))
          "
        />
      </ElFormItem>
      <ElFormItem v-if="capability.qualities?.length" label="画质">
        <ElSelect
          v-model="config.quality"
          class="w-full"
          :options="
            capability.qualities.map((item) => ({ label: item, value: item }))
          "
        />
      </ElFormItem>
    </template>

    <!-- 参考图：每项为地址或引用，引用取到数组时展开 -->
    <ElFormItem
      v-if="referenceMax > 0"
      :label="`参考图（最多 ${referenceMax} 张）`"
    >
      <div class="w-full">
        <div
          v-for="(_, index) in config.referenceImageUrls"
          :key="index"
          class="mb-2 flex items-center gap-2"
        >
          <ElInput
            v-model="config.referenceImageUrls[index]"
            placeholder="图片地址，或 {{image_1.url}}"
            @focus="focused = index as number"
          />
          <ElButton
            type="danger"
            link
            @click="config.referenceImageUrls.splice(index, 1)"
          >
            <IconifyIcon icon="lucide:trash-2" />
          </ElButton>
        </div>
        <ElButton
          :disabled="(config.referenceImageUrls || []).length >= referenceMax"
          @click="handleAddReference"
        >
          添加参考图
        </ElButton>
      </div>
    </ElFormItem>

    <ElFormItem label="超时（秒）">
      <ElInputNumber
        controls-position="right"
        v-model="config.timeoutSeconds"
        class="!w-full"
        :min="1"
        :max="600"
        :precision="0"
        placeholder="默认 300"
      />
    </ElFormItem>
    <div class="text-muted-foreground mb-2 text-xs leading-[18px]">
      复用 AI
      绘画：图片记录在「我的绘画」，用量与绘画一致；每次提交都会计费，失败不重试。
      停止、超时只中断等待，上游任务可能仍会出图；Midjourney
      需配置回调或同步任务
    </div>
    <div class="text-muted-foreground text-xs">
      输出：<code v-pre>{{ 节点编号.url }}</code><!--
      -->、<code v-pre>{{ 节点编号.urls }}</code><!--
      -->、<code v-pre>{{ 节点编号.imageId }}</code><!--
      -->、<code v-pre>{{ 节点编号.width }}</code><!--
      -->、<code v-pre>{{ 节点编号.height }}</code>
    </div>
    <NodeReferenceTags :references="references" @insert="handleInsert" />
  </ElForm>
</template>
