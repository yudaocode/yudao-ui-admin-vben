<!-- 项目详情页 -->
<script lang="ts" setup>
import type { PmsProjectRespVO } from '#/api/pms/pm/project';

import { computed, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import { confirm, Page } from '@vben/common-ui';
import {
  PmsProjectStatus,
  PmsProjectType,
  PmsWorkItemType,
} from '@vben/constants';
import { IconifyIcon } from '@vben/icons';
import { parseId } from '@vben/utils';

import {
  ElButton,
  ElDropdown,
  ElDropdownItem,
  ElDropdownMenu,
  ElMessage,
  ElTabPane,
  ElTabs,
} from 'element-plus';

import { getProject } from '#/api/pms/pm/project';
import {
  createProjectFavorite,
  deleteProjectFavorite,
} from '#/api/pms/pm/project/favorite';
import { exitProject } from '#/api/pms/pm/project/member';
import { IterationList } from '#/views/pms/pm/iteration/components';
import {
  WorkItemAllList,
  WorkItemList,
} from '#/views/pms/pm/workitem/list/components';

import ProjectGantt from './modules/gantt.vue';
import ProjectOverview from './modules/overview.vue';
import PlanningBoard from './modules/planning-board.vue';
import ProjectWorkLog from './modules/work-log.vue';

defineOptions({ name: 'PmsProjectDetail' });

type ProjectDetailTab =
  | 'all'
  | 'defect'
  | 'gantt'
  | 'iteration'
  | 'overview'
  | 'planning'
  | 'requirement'
  | 'task'
  | 'worklog';

const { push, replace } = useRouter();
const route = useRoute();
const loading = ref(true);
const project = ref<PmsProjectRespVO>();
const activeTab = ref<ProjectDetailTab>('task');
const agileProject = computed(
  () => project.value?.type === PmsProjectType.AGILE,
);
const editable = computed(() =>
  Boolean(
    project.value?.writeStatus &&
    project.value.status === PmsProjectStatus.ACTIVE,
  ),
); // 当前用户是否可以编辑项目业务数据
const agileTabs: ProjectDetailTab[] = [
  'overview',
  'planning',
  'iteration',
  'all',
  'requirement',
  'task',
  'defect',
  'gantt',
  'worklog',
]; // 敏捷项目页签
const generalTabs: ProjectDetailTab[] = ['overview', 'task', 'gantt']; // 普通项目页签

/** 查询项目详情 */
async function getProjectDetail() {
  loading.value = true;
  try {
    project.value = await getProject(parseId(route.params.id) as number);
    initActiveTab();
  } finally {
    loading.value = false;
  }
}

/** 初始化当前业务页签 */
function initActiveTab() {
  const availableTabs = agileProject.value ? agileTabs : generalTabs;
  const requestedTab =
    typeof route.query.tabs === 'string'
      ? (route.query.tabs as ProjectDetailTab)
      : undefined;
  activeTab.value =
    requestedTab && availableTabs.includes(requestedTab)
      ? requestedTab
      : 'task';
}

/** 切换项目详情页签 */
function handleTabChange(tab: number | string) {
  replace({
    query: {
      ...route.query,
      tabs: String(tab),
    },
  });
}

/** 切换项目关注状态 */
async function handleCollect(currentProject: PmsProjectRespVO) {
  try {
    await (currentProject.favoriteStatus
      ? deleteProjectFavorite(currentProject.id)
      : createProjectFavorite(currentProject.id));
  } catch {
    // 请求失败时在此中止，保留原收藏状态
    return;
  }
  currentProject.favoriteStatus = !currentProject.favoriteStatus;
  ElMessage.success(currentProject.favoriteStatus ? '收藏成功' : '已取消收藏');
}

/** 处理项目更多操作 */
function handleProjectCommand(command: string) {
  const currentProject = project.value;
  if (!currentProject) {
    return;
  }
  if (command === 'favorite') {
    return handleCollect(currentProject);
  } else if (command === 'config') {
    handleConfig(currentProject);
  } else if (command === 'exit') {
    return handleExit(currentProject);
  }
}

/** 打开项目设置 */
function handleConfig(currentProject: PmsProjectRespVO) {
  push({
    name: 'PmsProjectConfig',
    params: {
      id: currentProject.id,
    },
    query: { pageKey: 'PmsProjectConfig' },
  });
}

/** 主动退出项目 */
async function handleExit(currentProject: PmsProjectRespVO) {
  try {
    await confirm(
      `确认退出项目“${currentProject.name}”吗？退出后将不能访问该项目，需要项目管理员重新邀请才能加入。`,
    );
  } catch {
    return;
  }
  // 发起退出
  await exitProject(currentProject.id);
  ElMessage.success('已退出项目');
  close();
}

/** 关闭项目详情 */
function close() {
  push({ name: 'PmsProjectList' });
}

/** 同步浏览器前进、后退触发的页签变化 */
watch(
  () => route.query.tabs,
  () => {
    if (project.value?.id) {
      initActiveTab();
    }
  },
);

/** 初始化 */
onMounted(async () => {
  if (!route.params.id || parseId(route.params.id) === undefined) {
    ElMessage.warning('参数错误，项目不能为空！');
    close();
    return;
  }
  await getProjectDetail();
});
</script>

<template>
  <Page auto-content-height>
    <div v-loading="loading" class="flex h-full flex-col p-4">
      <!-- 项目工作区标题 -->
      <div class="flex items-center justify-between gap-4 pb-4">
        <div class="flex min-w-0 items-center gap-3">
          <ElButton circle @click="close">
            <IconifyIcon icon="ep:arrow-left" />
          </ElButton>
          <div class="min-w-0">
            <h2 class="m-0 truncate text-xl font-semibold">
              {{ project?.name }}
            </h2>
            <div
              class="mt-1 truncate text-[13px] text-[var(--el-text-color-secondary)]"
              :title="project?.description"
            >
              {{ project?.description || '暂无项目描述' }}
            </div>
          </div>
        </div>
        <ElDropdown
          v-if="project?.id"
          trigger="click"
          @command="handleProjectCommand"
        >
          <ElButton>
            更多
            <IconifyIcon class="ml-1" icon="ep:arrow-down" />
          </ElButton>
          <template #dropdown>
            <ElDropdownMenu>
              <ElDropdownItem v-if="project.memberStatus" command="favorite">
                {{ project.favoriteStatus ? '取消星标' : '星标项目' }}
              </ElDropdownItem>
              <ElDropdownItem v-if="project.adminStatus" command="config">
                项目设置
              </ElDropdownItem>
              <ElDropdownItem v-if="project.exitStatus" command="exit" divided>
                退出项目
              </ElDropdownItem>
            </ElDropdownMenu>
          </template>
        </ElDropdown>
      </div>

      <ElTabs
        v-if="project?.id"
        v-model="activeTab"
        class="min-h-0 flex-1 [&>div>.el-tab-pane]:h-full [&>div>.el-tab-pane]:overflow-y-auto [&_.el-tabs__header]:!mb-5"
        @tab-change="handleTabChange"
      >
        <ElTabPane label="项目概况" lazy name="overview">
          <ProjectOverview
            v-if="activeTab === 'overview'"
            :editable="editable"
            :project="project"
          />
        </ElTabPane>
        <ElTabPane v-if="agileProject" label="待规划" lazy name="planning">
          <PlanningBoard
            :editable="editable"
            :project-id="project.id"
            :project-type="project.type"
          />
        </ElTabPane>
        <ElTabPane v-if="agileProject" label="迭代" lazy name="iteration">
          <IterationList :editable="editable" :project-id="project.id" />
        </ElTabPane>
        <ElTabPane v-if="agileProject" label="全部事项" lazy name="all">
          <WorkItemAllList
            :editable="editable"
            :project-id="project.id"
            :project-type="project.type"
          />
        </ElTabPane>
        <ElTabPane v-if="agileProject" label="需求" lazy name="requirement">
          <WorkItemList
            :editable="editable"
            :project-id="project.id"
            :project-type="project.type"
            :type="PmsWorkItemType.REQUIREMENT"
          />
        </ElTabPane>
        <ElTabPane label="任务" lazy name="task">
          <WorkItemList
            default-view-mode="board"
            :editable="editable"
            :project-id="project.id"
            :project-type="project.type"
            :type="PmsWorkItemType.TASK"
          />
        </ElTabPane>
        <ElTabPane v-if="agileProject" label="缺陷" lazy name="defect">
          <WorkItemList
            :editable="editable"
            :project-id="project.id"
            :project-type="project.type"
            :type="PmsWorkItemType.DEFECT"
          />
        </ElTabPane>
        <ElTabPane label="甘特图" lazy name="gantt">
          <ProjectGantt
            :editable="editable"
            :project-id="project.id"
            :project-type="project.type"
          />
        </ElTabPane>
        <ElTabPane v-if="agileProject" label="工时" lazy name="worklog">
          <ProjectWorkLog
            :editable="editable"
            :project-id="project.id"
            :project-type="project.type"
          />
        </ElTabPane>
      </ElTabs>
    </div>
  </Page>
</template>
