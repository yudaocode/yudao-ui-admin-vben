<!-- AI 短剧：规划分镜并审阅；规划结果不保存，可多次规划对比，确认后导入替换当前剧本的分镜 -->
<script lang="ts" setup>
import type { AiDramaProjectDetailRespVO } from '#/api/ai/creation/drama/project';
import type { AiDramaStoryboardRespVO } from '#/api/ai/creation/drama/storyboard';

import { computed, ref } from 'vue';

import { confirm, useVbenModal } from '@vben/common-ui';
import { IconifyIcon } from '@vben/icons';

import {
  ElAlert,
  ElButton,
  ElEmpty,
  ElInput,
  ElInputNumber,
  ElMessage,
  ElRadioButton,
  ElRadioGroup,
  ElTable,
  ElTableColumn,
  ElTag,
} from 'element-plus';

import {
  importDramaStoryboardList,
  planDramaStoryboardList,
} from '#/api/ai/creation/drama/script';

defineOptions({ name: 'AiDramaPlanReviewDialog' });

const props = defineProps<{
  chatModelId?: number;
  detail: AiDramaProjectDetailRespVO;
}>();
const emit = defineEmits<{ success: [] }>();

const visible = ref(false);
const importing = ref(false);
const planning = ref(false);
const candidates = ref<AiDramaStoryboardRespVO[][]>([]); // 候选方案
const candidateIndex = ref(0); // 当前方案

const current = computed(() => candidates.value[candidateIndex.value] || []);
const planWarnings = computed(() =>
  current.value.flatMap((item, index) =>
    (item.planWarnings || []).map(
      (warning) => `第 ${index + 1} 镜「${item.title || ''}」：${warning}`,
    ),
  ),
); // 规划提示：带上第几个镜头
const totalDuration = computed(() =>
  current.value.reduce((sum, item) => sum + (item.duration || 0), 0),
);

/** 原文场次：分镜规划返回的场次；没有时按镜头序号 */
function getSceneNumber(item: AiDramaStoryboardRespVO): number {
  return (item.continuity?.sceneNumber as number) ?? item.sceneNo ?? 0;
}

const checkpoints = computed(() => {
  const map = new Map<
    number,
    { count: number; duration: number; sceneNumber: number }
  >();
  current.value.forEach((item) => {
    const sceneNumber = getSceneNumber(item);
    const checkpoint = map.get(sceneNumber) || {
      sceneNumber,
      count: 0,
      duration: 0,
    };
    checkpoint.count++;
    checkpoint.duration += item.duration || 0;
    map.set(sceneNumber, checkpoint);
  });
  return [...map.values()].toSorted((a, b) => a.sceneNumber - b.sceneNumber);
}); // 检查点：每个原文场次的镜头数、时长

/** 角色名：未指定时为旁白 */
function getCharacterName(characterId?: number) {
  return (
    props.detail.characters.find((item) => item.id === characterId)?.name ||
    '旁白'
  );
}

/** 移除一个镜头 */
function handleRemove(index: number) {
  current.value.splice(index, 1);
}

const [Modal, modalApi] = useVbenModal({
  onOpenChange(isOpen: boolean) {
    visible.value = isOpen;
  },
});

/** 规划：多场剧本按场逐场规划（后端），只返回不保存；导入确认前原分镜保留 */
async function handlePlan() {
  if (planning.value) {
    return;
  }
  planning.value = true;
  try {
    const list = await planDramaStoryboardList(
      props.detail.project.id,
      props.chatModelId,
    );
    if (!visible.value) {
      return;
    }
    // 规划期间剧本有了新版本：返回的分镜不属于当前剧本，丢弃
    const scriptId = props.detail.script?.id;
    if (list.some((item) => item.scriptId && item.scriptId !== scriptId)) {
      ElMessage.warning('剧本已有新版本，请关闭后重新规划分镜');
      return;
    }
    candidates.value.push(list);
    candidateIndex.value = candidates.value.length - 1;
  } finally {
    planning.value = false;
  }
}

/** 导入此方案：剧本已有新版本时，后端拒绝导入 */
async function handleImport() {
  const scriptId = props.detail.script?.id;
  if (!scriptId || current.value.length === 0) {
    return;
  }
  const data = {
    projectId: props.detail.project.id,
    scriptId,
    storyboards: current.value,
  };
  try {
    await confirm(
      `导入后替换当前剧本的全部 ${props.detail.storyboards.length} 个镜头（包括已生成的关键帧、视频），是否继续？`,
    );
  } catch {
    return;
  }
  importing.value = true;
  try {
    await importDramaStoryboardList(data);
    ElMessage.success('已导入分镜');
    await modalApi.close();
    emit('success');
  } finally {
    importing.value = false;
  }
}

/**
 * 打开：规划结果只保存在本次打开的窗口中
 *
 * @param options.autoPlan 是否立即开始规划（「从剧本生成分镜」）
 */
function open(options?: { autoPlan?: boolean }) {
  candidates.value = [];
  candidateIndex.value = 0;
  visible.value = true;
  modalApi.open();
  if (options?.autoPlan) {
    handlePlan();
  }
}

/** 供父组件打开弹窗 */
defineExpose({ open });
</script>

<template>
  <Modal title="规划分镜" class="w-[1100px]">
    <div class="mb-3 flex flex-wrap items-center gap-3">
      <ElRadioGroup v-if="candidates.length > 0" v-model="candidateIndex">
        <ElRadioButton
          v-for="(item, index) in candidates"
          :key="index"
          :value="index"
        >
          方案 {{ index + 1 }}（{{ item.length }} 镜）
        </ElRadioButton>
      </ElRadioGroup>
      <ElButton :loading="planning" @click="handlePlan">
        <IconifyIcon icon="lucide:wand-sparkles" class="mr-1 inline" />
        {{ candidates.length > 0 ? '再规划一版' : '开始规划' }}
      </ElButton>
      <span class="text-muted-foreground text-xs">
        规划结果只保存在当前窗口，关闭后丢失
      </span>
    </div>
    <ElEmpty
      v-if="current.length === 0"
      :description="planning ? '规划中，请稍候' : '尚未规划'"
    />
    <template v-else>
      <!-- 检查点：按剧本原文场次核对覆盖情况 -->
      <div class="mb-3 flex flex-wrap gap-2">
        <ElTag
          v-for="item in checkpoints"
          :key="item.sceneNumber"
          :type="item.duration > 0 ? 'success' : 'warning'"
        >
          场次 {{ item.sceneNumber }} · {{ item.count }} 镜 ·
          {{ item.duration }} 秒
        </ElTag>
        <ElTag type="info">
          合计 {{ totalDuration }} 秒；当前已有
          {{ detail.storyboards.length }} 个镜头
        </ElTag>
      </div>
      <!-- 规划提示：例如角色指定的形象无法唯一匹配，已使用初始形象，导入前请检查 -->
      <ElAlert
        v-if="planWarnings.length > 0"
        type="warning"
        show-icon
        :closable="false"
        class="mb-3"
        :title="`有 ${planWarnings.length} 处需要检查`"
      >
        <div v-for="(item, index) in planWarnings" :key="index">{{ item }}</div>
      </ElAlert>
      <ElTable :data="current" max-height="440" size="small">
        <ElTableColumn label="#" width="50" align="center">
          <template #default="{ $index }">{{ $index + 1 }}</template>
        </ElTableColumn>
        <ElTableColumn label="原文场次" width="80" align="center">
          <template #default="{ row }">
            {{ getSceneNumber(row as AiDramaStoryboardRespVO) }}
          </template>
        </ElTableColumn>
        <ElTableColumn label="镜头序号" width="120">
          <template #default="{ row }">
            <ElInputNumber
              v-model="row.sceneNo"
              :min="1"
              size="small"
              controls-position="right"
              class="!w-[90px]"
            />
          </template>
        </ElTableColumn>
        <ElTableColumn label="标题" width="160">
          <template #default="{ row }">
            <ElInput v-model="row.title" size="small" :maxlength="255" />
          </template>
        </ElTableColumn>
        <ElTableColumn label="画面描述" min-width="280">
          <template #default="{ row }">
            <ElInput
              v-model="row.sceneText"
              type="textarea"
              :rows="2"
              size="small"
            />
          </template>
        </ElTableColumn>
        <ElTableColumn label="台词" width="180">
          <template #default="{ row }">
            <div
              v-for="(dialogue, i) in row.dialogues || []"
              :key="i"
              class="text-xs"
            >
              {{ getCharacterName(dialogue.characterId) }}：{{ dialogue.line }}
            </div>
          </template>
        </ElTableColumn>
        <ElTableColumn label="时长（秒）" width="130">
          <template #default="{ row }">
            <ElInputNumber
              v-model="row.duration"
              :min="1"
              :max="60"
              size="small"
              controls-position="right"
              class="!w-[100px]"
            />
          </template>
        </ElTableColumn>
        <ElTableColumn label="操作" width="70" align="center">
          <template #default="{ $index }">
            <ElButton
              type="danger"
              link
              size="small"
              @click="handleRemove($index)"
            >
              移除
            </ElButton>
          </template>
        </ElTableColumn>
      </ElTable>
    </template>
    <template #footer>
      <ElButton @click="modalApi.close()">取消</ElButton>
      <ElButton
        type="primary"
        :loading="importing"
        :disabled="current.length === 0 || planning"
        @click="handleImport"
      >
        导入此方案
      </ElButton>
    </template>
  </Modal>
</template>
