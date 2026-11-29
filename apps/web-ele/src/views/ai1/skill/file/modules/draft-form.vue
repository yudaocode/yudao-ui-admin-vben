<script lang="ts" setup>
import { computed, reactive, ref, watch } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import {
  ElButton,
  ElForm,
  ElFormItem,
  ElInput,
  ElRadioButton,
  ElRadioGroup,
} from 'element-plus';

import { generateSkillDraft, optimizeSkillDraft } from '#/api/ai1/skill';

/** AI 技能 SKILL.md 草稿表单：生成，或优化 / 改写当前内容；确认后回填编辑器，失败时保留需求与已有草稿 */
defineOptions({ name: 'AiSkillDraftForm' });

const emit = defineEmits<{
  apply: [content: string]; // 确认回填
}>();

/** 方式：generate - 生成；optimize - 优化 / 改写当前内容 */
type DraftMode = 'generate' | 'optimize';

const skillId = ref<number>(); // 技能编号
const mode = ref<DraftMode>('generate'); // 方式
const requirements = reactive<Record<DraftMode, string>>({
  generate: '',
  optimize: '',
}); // 各方式的需求说明或优化方向
const drafts = reactive<Record<DraftMode, string>>({
  generate: '',
  optimize: '',
}); // 各方式的草稿
const generating = ref(false); // 生成中
const currentContent = ref(''); // 编辑器中的当前内容（含未保存的修改）

/** 生成草稿：生成不传当前内容，优化 / 改写传当前内容；失败时不清空需求与已有草稿 */
async function handleGenerate() {
  if (!skillId.value) {
    return;
  }
  const targetMode = mode.value;
  const requirement = requirements[targetMode].trim() || undefined;
  generating.value = true;
  try {
    drafts[targetMode] =
      targetMode === 'optimize'
        ? await optimizeSkillDraft({
            skillId: skillId.value,
            requirement,
            content: currentContent.value,
          })
        : await generateSkillDraft({ skillId: skillId.value, requirement });
  } finally {
    generating.value = false;
  }
}

const [Modal, modalApi] = useVbenModal({
  // 需求与草稿按方式分别保留，再次打开时恢复
  destroyOnClose: false,
  confirmText: '确认回填',
  onConfirm() {
    emit('apply', drafts[mode.value]);
    modalApi.close();
  },
  onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      return;
    }
    // 打开弹窗：按入口预选方式；当前内容为空时只能生成
    const data = modalApi.getData() as
      | undefined
      | {
          content: string;
          mode: DraftMode;
          skillId: number;
        };
    if (!data) {
      return;
    }
    skillId.value = data.skillId;
    currentContent.value = data.content ?? '';
    mode.value = currentContent.value.trim() ? data.mode : 'generate';
  },
});

const title = computed(() =>
  mode.value === 'optimize' ? 'AI 优化 / 改写 SKILL.md' : 'AI 生成 SKILL.md',
);

/** 草稿为空或生成中时，不允许回填 */
watch(
  () => [drafts[mode.value], generating.value] as const,
  ([draft, loading]) => {
    modalApi.setState({ confirmDisabled: !draft?.trim() || loading });
  },
  { immediate: true },
);
</script>

<template>
  <Modal :title="title" class="w-[760px]">
    <ElForm label-width="90px">
      <ElFormItem label="方式">
        <div>
          <ElRadioGroup v-model="mode" :disabled="generating">
            <ElRadioButton value="generate">生成</ElRadioButton>
            <ElRadioButton value="optimize" :disabled="!currentContent.trim()">
              优化 / 改写
            </ElRadioButton>
          </ElRadioGroup>
          <div class="mt-1 text-xs leading-[18px] text-muted-foreground">
            {{
              mode === 'optimize'
                ? '基于编辑器中的当前内容（含未保存的修改）优化或改写'
                : '按需求说明重新生成整篇 SKILL.md，不参考当前内容'
            }}
          </div>
        </div>
      </ElFormItem>
      <ElFormItem :label="mode === 'optimize' ? '优化方向' : '需求说明'">
        <ElInput
          v-model="requirements[mode]"
          type="textarea"
          :rows="3"
          :maxlength="2000"
          show-word-limit
          :placeholder="
            mode === 'optimize'
              ? '例如：补充输出格式，精简步骤；改写为更易执行的清单'
              : '例如：分析订单统计口径，输出日报表格式'
          "
        />
      </ElFormItem>
      <ElFormItem label=" ">
        <ElButton type="primary" :loading="generating" @click="handleGenerate">
          {{ drafts[mode] ? '重新生成' : '生成草稿' }}
        </ElButton>
        <span class="ml-3 text-xs text-muted-foreground">
          草稿只在这里预览，确认回填后仍需手动保存
        </span>
      </ElFormItem>
      <ElFormItem label="草稿">
        <ElInput
          v-model="drafts[mode]"
          type="textarea"
          :rows="14"
          spellcheck="false"
          placeholder="生成后在此预览，可直接修改"
          :input-style="{
            fontFamily: 'monospace',
            fontSize: '13px',
            lineHeight: 1.6,
          }"
        />
      </ElFormItem>
    </ElForm>
  </Modal>
</template>
