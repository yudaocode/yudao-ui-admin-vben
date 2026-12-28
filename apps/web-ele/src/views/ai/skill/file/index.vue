<!-- 技能文件管理页：按文件暂存未保存的修改，离开前确认 -->
<script lang="ts" setup>
import type { AiSkillFileRespVO, AiSkillRespVO } from '#/api/ai/skill';

import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue';
import { onBeforeRouteLeave, useRoute, useRouter } from 'vue-router';

import { confirm, DocAlert, Page } from '@vben/common-ui';
import { useTabs } from '@vben/hooks';
import { IconifyIcon } from '@vben/icons';
import { parseId } from '@vben/utils';

import { ElCard, ElMessage, ElTag } from 'element-plus';

import { getSkill } from '#/api/ai/skill';

import FileEditor from './modules/file-editor.vue';
import FileTree from './modules/file-tree.vue';

defineOptions({ name: 'AiSkillFile' });

const route = useRoute();
const router = useRouter();
const tabs = useTabs();

const skillId = parseId(route.params.skillId);
const readonly = route.query.readonly === 'true'; // 是否只读：由入口页面决定，最终以后端校验为准
const fromManager = route.query.from === 'manager'; // 是否由控制台【Skills 管理】进入：默认预览，返回管理页
const skill = ref<AiSkillRespVO>();
const selectedNode = ref<AiSkillFileRespVO>();
const drafts = reactive<Record<number, string>>({}); // 各文件未保存的内容
const dirtyIds = computed(() => Object.keys(drafts).map(Number)); // 有未保存修改的文件编号

/** 选中节点 */
function handleSelect(node?: AiSkillFileRespVO) {
  selectedNode.value = node;
}

/** 暂存文件修改：content 为空时清除暂存 */
function handleDraft(id: number, content?: string) {
  if (content === undefined) {
    Reflect.deleteProperty(drafts, id);
  } else {
    drafts[id] = content;
  }
}

/** 文件树刷新后，丢弃已被删除文件的暂存内容 */
function handleLoaded(ids: number[]) {
  Object.keys(drafts).forEach((key) => {
    if (!ids.includes(Number(key))) {
      Reflect.deleteProperty(drafts, key);
    }
  });
}

let leaveConfirmed = false;
/** 关闭前确认：有未保存的修改时提示 */
async function confirmDiscard() {
  if (leaveConfirmed || dirtyIds.value.length === 0) {
    return true;
  }
  try {
    await confirm({
      title: '提示',
      content: `还有 ${dirtyIds.value.length} 个文件未保存，离开后修改将丢失，是否离开？`,
      icon: 'warning',
      confirmText: '离开',
      cancelText: '继续编辑',
    });
    leaveConfirmed = true;
    return true;
  } catch {
    return false;
  }
}

/** 刷新、关闭浏览器标签页时的原生提示：仅有未保存的修改时 */
function handleBeforeUnload(event: BeforeUnloadEvent) {
  if (dirtyIds.value.length > 0) {
    event.preventDefault();
    event.returnValue = ''; // 兼容旧版浏览器（如 Chrome 119 以前）需设置 returnValue
  }
}

/** 关闭：返回入口页面，控制台进入时回【Skills 管理】，其它回独立的 Skills 配置 */
async function close() {
  await tabs.closeCurrentTab();
  await router.push(
    fromManager ? '/ai/console/skill/manager' : { name: 'AiSkillConfig' },
  );
}

/** 返回 */
async function handleBack() {
  if (await confirmDiscard()) {
    await close();
  }
}

onBeforeRouteLeave(async () => await confirmDiscard());

/** 初始化 */
onMounted(() => window.addEventListener('beforeunload', handleBeforeUnload));

/** 卸载 */
onBeforeUnmount(() =>
  window.removeEventListener('beforeunload', handleBeforeUnload),
);

/** 初始化 */
onMounted(async () => {
  if (!skillId) {
    ElMessage.warning('参数错误，技能不能为空！');
    await close();
    return;
  }
  skill.value = await getSkill(skillId);
});
</script>

<template>
  <Page auto-content-height>
    <template #doc>
      <DocAlert title="Skills 技能" url="https://doc.iocoder.cn/ai/skill/" />
    </template>
    <div class="flex h-full flex-col gap-2">
      <!-- 头部 -->
      <ElCard shadow="never" :body-style="{ padding: '12px 16px' }">
        <div class="flex flex-wrap items-center gap-3">
          <IconifyIcon
            icon="lucide:arrow-left"
            class="size-5 flex-shrink-0 cursor-pointer"
            @click="handleBack"
          />
          <span class="text-base font-semibold">文件管理</span>
          <span class="text-sm text-muted-foreground">
            技能：{{ skill?.name }}
          </span>
          <ElTag v-if="readonly" type="warning">只读</ElTag>
          <ElTag v-else type="info">
            仅 SKILL.md 与 scripts/、reference/ 固定，其余可自由扩展
          </ElTag>
          <ElTag v-if="dirtyIds.length > 0" type="danger">
            {{ dirtyIds.length }} 个文件未保存
          </ElTag>
        </div>
      </ElCard>
      <!-- 文件树 + 编辑器 -->
      <ElCard
        shadow="never"
        class="min-h-0 flex-1"
        :body-style="{ height: '100%', padding: '12px' }"
      >
        <div v-if="skillId" class="flex h-full items-stretch gap-3">
          <FileTree
            :skill-id="skillId"
            :readonly="readonly"
            :dirty-ids="dirtyIds"
            @select="handleSelect"
            @loaded="handleLoaded"
          />
          <FileEditor
            :file="selectedNode"
            :readonly="readonly"
            :default-preview="fromManager"
            :skill-id="skillId"
            :drafts="drafts"
            @draft="handleDraft"
          />
        </div>
      </ElCard>
    </div>
  </Page>
</template>
