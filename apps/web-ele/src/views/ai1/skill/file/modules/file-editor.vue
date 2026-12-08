<script lang="ts" setup>
import type { AiSkillFileRespVO } from '#/api/ai1/skill';

import {
  computed,
  onBeforeUnmount,
  onMounted,
  reactive,
  ref,
  watch,
} from 'vue';

import { useVbenModal } from '@vben/common-ui';
import { AiSkillFileTypeEnum } from '@vben/constants';
import { IconifyIcon } from '@vben/icons';

import {
  ElButton,
  ElEmpty,
  ElInput,
  ElMessage,
  ElRadioButton,
  ElRadioGroup,
  ElTag,
} from 'element-plus';

import { getSkillFile, updateSkillFileContent } from '#/api/ai1/skill';
import { MarkdownView } from '#/components/markdown-view';
import { $t } from '#/locales';

import DraftForm from './draft-form.vue';

/** AI 技能文件编辑器：按文件暂存未保存的修改，切换文件不丢失；支持保存快捷键 */
defineOptions({ name: 'AiSkillFileEditor' });

const props = defineProps<{
  defaultPreview?: boolean; // 切换到 Markdown 文件时是否默认预览
  drafts: Record<number, string>; // 各文件未保存的内容，由父页面持有，key 为文件编号
  file?: AiSkillFileRespVO; // 选中的节点
  readonly?: boolean; // 是否只读
  skillId?: number; // 技能编号，AI 生成草稿使用
}>();

const emit = defineEmits<{
  draft: [id: number, content?: string]; // 暂存修改：content 为空时清除暂存
  saved: [id: number]; // 文件保存成功
}>();

const [DraftModal, draftModalApi] = useVbenModal({
  connectedComponent: DraftForm,
  destroyOnClose: false,
});

const loading = ref(false); // 内容的加载中
const saving = ref(false); // 保存的加载中
const content = ref(''); // 编辑器内容
const editorMode = ref<'edit' | 'preview'>('edit'); // 编辑模式：edit - 编辑；preview - 预览
const originals = reactive<Record<number, string>>({}); // 各文件已加载或已保存的内容

/** 保存快捷键提示 */
const saveShortcut = /Mac|iPhone|iPad/.test(navigator.platform)
  ? '⌘S'
  : 'Ctrl+S';
/** 是否为 Markdown 文件 */
const isMarkdown = computed(() => props.file?.fileType === 'md');
/** 是否为根级 SKILL.md */
const isSkillMd = computed(
  () => props.file?.parentId === 0 && props.file?.name === 'SKILL.md',
);
/** 预览内容：根级 SKILL.md 文首有完整的 --- 头信息时拆出单独展示（兼容 BOM、CRLF），其余作为 Markdown 正文 */
const preview = computed<{ body: string; frontmatter: null | string }>(() => {
  const match = isSkillMd.value
    ? content.value.match(/^\uFEFF?---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/)
    : null;
  if (!match) {
    return { frontmatter: null, body: content.value };
  }
  return {
    frontmatter: (match[1] ?? '').replaceAll('\r\n', '\n'),
    body: content.value.slice(match[0].length),
  };
});
/** 当前文件是否有未保存的修改 */
const dirty = computed(() => !!props.file && props.file.id in props.drafts);

/** 预览中改名为非 Markdown 文件时，回到编辑模式，避免编辑区被隐藏 */
watch(isMarkdown, (value) => {
  if (!value) {
    editorMode.value = 'edit';
  }
});

/** 记录修改：与已保存内容不同则暂存，相同则清除暂存 */
function markDraft(id: number, value: string) {
  emit('draft', id, value === originals[id] ? undefined : value);
}

/** 输入时暂存 */
function handleInput(value: string) {
  content.value = value;
  if (props.file) {
    markDraft(props.file.id, value);
  }
}

/** 已暂存的内容优先，其次为已加载的内容 */
function resolveContent(id: number) {
  return id in props.drafts ? (props.drafts[id] ?? '') : (originals[id] ?? '');
}

/** 加载文件内容 */
async function loadContent(id: number) {
  loading.value = true;
  try {
    const data = await getSkillFile(id);
    originals[id] = data.content ?? '';
    if (props.file?.id === id) {
      content.value = resolveContent(id);
    }
  } finally {
    loading.value = false;
  }
}

/** 监听选中节点，切换文件时加载内容 */
watch(
  () => props.file?.id,
  (id) => {
    editorMode.value =
      props.defaultPreview && isMarkdown.value ? 'preview' : 'edit';
    content.value = '';
    if (id && props.file?.type === AiSkillFileTypeEnum.FILE) {
      // 已加载过的文件直接取暂存或缓存，避免丢失未保存内容
      if (id in originals) {
        content.value = resolveContent(id);
      } else {
        loadContent(id);
      }
    }
  },
  { immediate: true },
);

/** 保存文件内容 */
async function handleSave() {
  if (
    !props.file ||
    props.readonly ||
    saving.value ||
    props.file.type !== AiSkillFileTypeEnum.FILE
  ) {
    return;
  }
  const id = props.file.id;
  const value = content.value;
  saving.value = true;
  try {
    await updateSkillFileContent({ id, content: value });
    originals[id] = value;
    emit('draft', id);
    ElMessage.success($t('ui.actionMessage.operationSuccess'));
    emit('saved', id);
  } finally {
    saving.value = false;
  }
}

/** 打开 AI 草稿表单：generate - 生成；optimize - 优化 / 改写当前内容（含未保存的修改） */
function handleOpenDraft(mode: 'generate' | 'optimize') {
  draftModalApi
    .setData({ content: content.value, mode, skillId: props.skillId })
    .open();
}

/** 确认回填草稿：只回填编辑器并标记未保存，由用户再保存 */
function handleApplyDraft(draft: string) {
  content.value = draft;
  editorMode.value = 'edit';
  if (props.file) {
    markDraft(props.file.id, draft);
  }
}

/** 保存快捷键：Ctrl/⌘ + S */
function handleKeydown(event: KeyboardEvent) {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
    event.preventDefault();
    handleSave();
  }
}
onMounted(() => window.addEventListener('keydown', handleKeydown));
onBeforeUnmount(() => window.removeEventListener('keydown', handleKeydown));
</script>

<template>
  <div
    class="flex min-w-0 flex-1 flex-col overflow-hidden rounded-md border border-border"
  >
    <!-- 未选中 -->
    <div v-if="!file" class="flex flex-1 items-center justify-center">
      <ElEmpty description="请选择左侧文件" />
    </div>
    <!-- 选中目录 -->
    <div
      v-else-if="file.type === AiSkillFileTypeEnum.DIRECTORY"
      class="flex flex-1 items-center justify-center"
    >
      <ElEmpty :description="`目录[${file.name}]下可新建文件或子目录`" />
    </div>
    <!-- 选中文件 -->
    <template v-else>
      <div
        class="flex flex-wrap items-center justify-between gap-2 border-b border-border px-3 py-2"
      >
        <span class="flex min-w-0 items-center gap-2 font-semibold">
          <span class="truncate" :title="file.name">{{ file.name }}</span>
          <ElTag v-if="file.fileType">{{ file.fileType }}</ElTag>
          <ElTag v-if="file.locked" type="warning">固定</ElTag>
          <ElTag v-if="dirty" type="danger">未保存</ElTag>
        </span>
        <div class="flex flex-wrap items-center gap-3">
          <ElRadioGroup v-if="isMarkdown" v-model="editorMode">
            <ElRadioButton value="edit">编辑</ElRadioButton>
            <ElRadioButton value="preview">预览</ElRadioButton>
          </ElRadioGroup>
          <!-- AI 草稿：生成整篇，或优化 / 改写当前内容；只读（市场查看）时不展示 -->
          <template v-if="!readonly && isSkillMd">
            <ElButton
              v-access:code="['ai1:skill:update']"
              class="!ml-0"
              @click="handleOpenDraft('generate')"
            >
              <IconifyIcon icon="lucide:wand-sparkles" class="mr-1" />
              AI 生成
            </ElButton>
            <ElButton
              v-access:code="['ai1:skill:update']"
              class="!ml-0"
              :disabled="!content.trim()"
              @click="handleOpenDraft('optimize')"
            >
              <IconifyIcon icon="lucide:pen-line" class="mr-1" />
              AI 优化 / 改写
            </ElButton>
          </template>
          <ElButton
            v-if="!readonly"
            v-access:code="['ai1:skill:update']"
            type="primary"
            class="!ml-0"
            :loading="saving"
            @click="handleSave"
          >
            保存内容（{{ saveShortcut }}）
          </ElButton>
        </div>
      </div>
      <div v-loading="loading" class="relative min-h-0 flex-1">
        <div v-show="editorMode === 'edit'" class="h-full p-2.5">
          <ElInput
            :model-value="content"
            type="textarea"
            resize="none"
            class="skill-file-editor h-full font-mono text-[13px]"
            spellcheck="false"
            :readonly="readonly"
            @update:model-value="handleInput"
          />
        </div>
        <!-- Markdown 预览 -->
        <div
          v-if="editorMode === 'preview'"
          class="h-full overflow-auto px-4 pb-3 pt-2"
        >
          <!-- SKILL.md 头信息：按纯文本逐行展示，避免 name、description 被 Markdown 解析成标题 -->
          <div
            v-if="preview.frontmatter !== null"
            class="mb-3 whitespace-pre-wrap break-words rounded border border-[var(--el-color-primary-light-7)] bg-[var(--el-color-primary-light-9)] px-3 py-2 font-mono text-sm leading-relaxed"
            v-text="preview.frontmatter"
          ></div>
          <MarkdownView
            class="skill-markdown-preview"
            :content="preview.body"
          />
        </div>
      </div>
    </template>
    <!-- 表单弹窗：AI 生成、优化 / 改写 SKILL.md 草稿 -->
    <DraftModal v-if="skillId" @apply="handleApplyDraft" />
  </div>
</template>

<style scoped>
.skill-file-editor :deep(.el-textarea__inner) {
  height: 100%;
  line-height: 1.625;
}

/* 深色主题：MarkdownView 正文、标题、列表固定为浅色主题文字色，这里改用主题前景色，浅色主题保持原样 */
.dark .skill-markdown-preview,
.dark .skill-markdown-preview :deep(:is(h1, h2, h3, h4, h5, h6, ul, ol, li)) {
  color: hsl(var(--foreground));
}
</style>
