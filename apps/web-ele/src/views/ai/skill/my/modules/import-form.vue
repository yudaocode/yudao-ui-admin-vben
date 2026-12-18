<!-- AI 技能导入：上传 ZIP（先解析确认再导入）、从 Git 拉取（一次性，不做持续同步） -->
<script lang="ts" setup>
import type { UploadFile } from 'element-plus';

import type { AiSkillImportZipPreviewRespVO } from '#/api/ai/skill';

import { ref, watch } from 'vue';

import { alert, useVbenModal } from '@vben/common-ui';
import { IconifyIcon } from '@vben/icons';
import { formatFileSize } from '@vben/utils';

import {
  ElAlert,
  ElCheckbox,
  ElDescriptions,
  ElDescriptionsItem,
  ElMessage,
  ElTabPane,
  ElTabs,
  ElTag,
  ElUpload,
} from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import {
  importSkillGitMy,
  importSkillZipMy,
  previewSkillZipImportMy,
} from '#/api/ai/skill';

import { useImportGitFormSchema } from '../../data';

/** AI 技能导入弹窗：上传 ZIP、从 Git 拉取 */
defineOptions({ name: 'AiSkillImportForm' });

const emit = defineEmits<{ success: [] }>();

const ZIP_SIZE_MAX_MB = 4; // 压缩包的最大体积，取自后端 AiSkillUtils.ZIP_SIZE_MAX
const FILE_TYPES = 'md、txt、json、yaml、yml、csv'; // 允许导入的文件类型，取自后端 AiSkillUtils.FILE_TYPES

const activeTab = ref<'git' | 'zip'>('zip'); // 当前的导入方式

const zipFile = ref<File>(); // 已选的压缩包
const parsing = ref(false); // 解析中
const preview = ref<AiSkillImportZipPreviewRespVO>(); // 解析结果；解析失败时为空
const zipOverwrite = ref(true); // 已有同名技能时是否覆盖

const [GitForm, gitFormApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    labelWidth: 90,
  },
  layout: 'horizontal',
  schema: useImportGitFormSchema(),
  showDefaultActions: false,
});

/** 选择了压缩包：先解析，确认后再导入 */
async function handleFileChange(uploadFile: UploadFile) {
  const file = uploadFile.raw;
  if (!file) {
    return;
  }
  if (!file.name.toLowerCase().endsWith('.zip')) {
    ElMessage.warning('请选择 .zip 文件');
    return;
  }
  if (file.size > ZIP_SIZE_MAX_MB * 1024 * 1024) {
    ElMessage.warning(`压缩包不能超过 ${ZIP_SIZE_MAX_MB} MB`);
    return;
  }
  zipFile.value = file;
  preview.value = undefined;
  zipOverwrite.value = true;
  parsing.value = true;
  try {
    preview.value = await previewSkillZipImportMy(file);
  } catch {
    // 只保留「解析失败」的状态
  } finally {
    parsing.value = false;
  }
}

/** 导入已解析的压缩包 */
async function submitZip() {
  if (!zipFile.value || !preview.value) {
    return;
  }
  modalApi.lock();
  try {
    await importSkillZipMy(
      zipFile.value,
      preview.value.exists && zipOverwrite.value,
    );
    ElMessage.success('导入成功');
    await modalApi.close();
    emit('success');
  } finally {
    modalApi.unlock();
  }
}

/** 从 Git 拉取并导入 */
async function submitGit() {
  const { valid } = await gitFormApi.validate();
  if (!valid) {
    return;
  }
  modalApi.lock();
  try {
    const form = await gitFormApi.getValues();
    const result = await importSkillGitMy({
      url: form.url.trim(),
      branch: form.branch?.trim() || undefined,
      directory: form.directory?.trim() || undefined,
      token: form.token || undefined,
      overwrite: form.overwrite,
    });
    await modalApi.close();
    emit('success');
    // 有没导入的文件时，列出来让用户知道
    if (result.skippedCount > 0) {
      const paths = result.skippedPaths || [];
      const more =
        result.skippedCount > paths.length
          ? ` 等 ${result.skippedCount} 个`
          : '';
      await alert(
        `技能 ${result.name} 导入成功：${result.fileCount} 个文件。` +
          `有 ${result.skippedCount} 个文件没有导入（类型不支持、符号链接或子模块）：${paths.join('、')}${more}`,
        { icon: 'warning' },
      );
    } else {
      ElMessage.success(
        `技能 ${result.name} 导入成功：${result.fileCount} 个文件`,
      );
    }
  } finally {
    modalApi.unlock();
  }
}

const [Modal, modalApi] = useVbenModal({
  confirmText: '导入',
  async onConfirm() {
    await (activeTab.value === 'zip' ? submitZip() : submitGit());
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      return;
    }
    activeTab.value = 'zip';
    // 上次的压缩包仍在解析时保留它的状态（解析中不能另选文件），避免旧结果配上新文件
    if (!parsing.value) {
      zipFile.value = undefined;
      preview.value = undefined;
      zipOverwrite.value = true;
    }
    await gitFormApi.resetForm();
  },
});

/** ZIP 方式没有解析结果时不能导入 */
watch(
  [activeTab, preview],
  ([tab, result]) => {
    modalApi.setState({ confirmDisabled: tab === 'zip' && !result });
  },
  { immediate: true },
);
</script>

<template>
  <Modal title="导入 Skill" class="w-[640px]">
    <ElTabs v-model="activeTab" class="mx-4">
      <!-- 上传 ZIP -->
      <ElTabPane label="上传 ZIP" name="zip">
        <ElUpload
          drag
          action="#"
          accept=".zip,application/zip"
          :auto-upload="false"
          :show-file-list="false"
          :disabled="parsing"
          :on-change="handleFileChange"
        >
          <IconifyIcon
            icon="ep:upload-filled"
            class="size-9 text-[var(--el-text-color-placeholder)]"
          />
          <div class="el-upload__text">
            将 ZIP 文件拖到此处，或 <em>点击上传</em>
          </div>
          <template #tip>
            <div class="el-upload__tip">
              仅支持 .zip，不超过
              {{ ZIP_SIZE_MAX_MB }} MB；包内根目录或一级子目录需含 SKILL.md
            </div>
          </template>
        </ElUpload>

        <!-- 已选的文件与解析状态 -->
        <div
          v-if="zipFile"
          class="mt-3 flex items-center gap-2 rounded-md bg-muted px-3 py-2 text-[13px]"
        >
          <IconifyIcon icon="lucide:file-archive" class="size-4 shrink-0" />
          <span class="min-w-0 flex-1 truncate" :title="zipFile.name">
            {{ zipFile.name }}
          </span>
          <span class="shrink-0 text-muted-foreground">
            {{ formatFileSize(zipFile.size) }}
          </span>
          <ElTag v-if="parsing" type="info" size="small">解析中</ElTag>
          <ElTag v-else-if="preview" type="success" size="small">
            解析成功
          </ElTag>
          <ElTag v-else type="danger" size="small">解析失败</ElTag>
        </div>

        <!-- 解析结果 -->
        <template v-if="preview">
          <ElDescriptions class="mt-3" :column="2" size="small" border>
            <ElDescriptionsItem label="名称">
              {{ preview.name }}
            </ElDescriptionsItem>
            <ElDescriptionsItem label="版本">
              {{ preview.version }}
            </ElDescriptionsItem>
            <ElDescriptionsItem label="内容" :span="2">
              {{ preview.fileCount }} 个文件 ·
              {{ preview.directoryCount }} 个目录
            </ElDescriptionsItem>
            <ElDescriptionsItem label="简介" :span="2">
              {{ preview.description }}
            </ElDescriptionsItem>
          </ElDescriptions>
          <div class="mb-1.5 mt-3 flex items-center text-[13px]">
            <span class="font-semibold">SKILL.md 预览</span>
            <span class="ml-auto text-xs text-muted-foreground">
              导入后按目录层级写入技能文件树
            </span>
          </div>
          <pre
            class="m-0 max-h-[220px] overflow-auto whitespace-pre-wrap break-all rounded-md border border-border bg-muted px-3 py-2.5 font-mono text-xs leading-relaxed"
            >{{ preview.content }}</pre>
          <ElCheckbox v-if="preview.exists" v-model="zipOverwrite" class="mt-2">
            覆盖我已有的同名技能（不勾选则新建一个）
          </ElCheckbox>
        </template>
      </ElTabPane>

      <!-- 从 Git 拉取 -->
      <ElTabPane label="从 Git 拉取" name="git">
        <GitForm />
        <ElAlert type="info" :closable="false" show-icon>
          <div>一次性拉取：浅克隆指定分支，读取子目录后写入文件树。</div>
          <div>不做持续同步；仓库更新后可再次导入覆盖。</div>
          <div>
            只导入 {{ FILE_TYPES }} 文本文件，脚本、图片等其它文件会跳过。
          </div>
        </ElAlert>
      </ElTabPane>
    </ElTabs>
  </Modal>
</template>
