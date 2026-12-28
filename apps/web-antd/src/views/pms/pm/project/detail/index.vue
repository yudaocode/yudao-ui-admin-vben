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

import { Button, Dropdown, Menu, message, Spin, Tabs } from 'ant-design-vue';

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
const visitedTabs = ref(new Set<ProjectDetailTab>(['task'])); // 已激活过的页签，激活后保留挂载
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

/** 页签是否已激活过（首次激活后保留挂载，避免重复请求和状态丢失） */
function hasVisited(tab: ProjectDetailTab) {
  if (activeTab.value === tab) {
    visitedTabs.value.add(tab);
  }
  return visitedTabs.value.has(tab);
}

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
  message.success(currentProject.favoriteStatus ? '收藏成功' : '已取消收藏');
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
  message.success('已退出项目');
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
onMounted(() => {
  if (!route.params.id || parseId(route.params.id) === undefined) {
    message.warning('参数错误，项目不能为空！');
    close();
    return;
  }
  getProjectDetail();
});
</script>

<template>
  <Page auto-content-height>
    <Spin
      :spinning="loading"
      wrapper-class-name="h-full [&>.ant-spin-container]:flex [&>.ant-spin-container]:h-full [&>.ant-spin-container]:flex-col"
    >
      <!-- 项目工作区标题 -->
      <div class="flex items-center justify-between gap-4 pb-4">
        <div class="flex min-w-0 items-center gap-3">
          <Button shape="circle" @click="close">
            <IconifyIcon icon="lucide:arrow-left" />
          </Button>
          <div class="min-w-0">
            <h2 class="m-0 truncate text-xl font-semibold">
              {{ project?.name }}
            </h2>
            <div
              class="mt-1 truncate text-[13px] text-muted-foreground"
              :title="project?.description"
            >
              {{ project?.description || '暂无项目描述' }}
            </div>
          </div>
        </div>
        <Dropdown v-if="project?.id" trigger="click">
          <Button>
            更多
            <IconifyIcon class="ml-1" icon="lucide:chevron-down" />
          </Button>
          <template #overlay>
            <Menu @click="({ key }: any) => handleProjectCommand(key)">
              <Menu.Item v-if="project.memberStatus" key="favorite">
                {{ project.favoriteStatus ? '取消星标' : '星标项目' }}
              </Menu.Item>
              <Menu.Item v-if="project.adminStatus" key="config">
                项目设置
              </Menu.Item>
              <Menu.Divider v-if="project.exitStatus" />
              <Menu.Item v-if="project.exitStatus" key="exit">
                退出项目
              </Menu.Item>
            </Menu>
          </template>
        </Dropdown>
      </div>

      <Tabs
        v-if="project?.id"
        v-model:active-key="activeTab"
        class="min-h-0 flex-1 [&_.ant-tabs-content]:h-full [&_.ant-tabs-tabpane]:h-full [&_.ant-tabs-tabpane]:overflow-y-auto"
        @change="handleTabChange"
      >
        <Tabs.TabPane key="overview" tab="项目概况">
          <ProjectOverview
            v-if="hasVisited('overview')"
            v-show="activeTab === 'overview'"
            :editable="editable"
            :project="project"
          />
        </Tabs.TabPane>
        <Tabs.TabPane v-if="agileProject" key="planning" tab="待规划">
          <PlanningBoard
            v-if="hasVisited('planning')"
            v-show="activeTab === 'planning'"
            :editable="editable"
            :project-id="project.id"
            :project-type="project.type"
          />
        </Tabs.TabPane>
        <Tabs.TabPane v-if="agileProject" key="iteration" tab="迭代">
          <IterationList
            v-if="hasVisited('iteration')"
            v-show="activeTab === 'iteration'"
            :editable="editable"
            :project-id="project.id"
          />
        </Tabs.TabPane>
        <Tabs.TabPane v-if="agileProject" key="all" tab="全部事项">
          <WorkItemAllList
            v-if="hasVisited('all')"
            v-show="activeTab === 'all'"
            :editable="editable"
            :project-id="project.id"
            :project-type="project.type"
          />
        </Tabs.TabPane>
        <Tabs.TabPane v-if="agileProject" key="requirement" tab="需求">
          <WorkItemList
            v-if="hasVisited('requirement')"
            v-show="activeTab === 'requirement'"
            :editable="editable"
            :project-id="project.id"
            :project-type="project.type"
            :type="PmsWorkItemType.REQUIREMENT"
          />
        </Tabs.TabPane>
        <Tabs.TabPane key="task" tab="任务">
          <WorkItemList
            v-if="hasVisited('task')"
            v-show="activeTab === 'task'"
            default-view-mode="board"
            :editable="editable"
            :project-id="project.id"
            :project-type="project.type"
            :type="PmsWorkItemType.TASK"
          />
        </Tabs.TabPane>
        <Tabs.TabPane v-if="agileProject" key="defect" tab="缺陷">
          <WorkItemList
            v-if="hasVisited('defect')"
            v-show="activeTab === 'defect'"
            :editable="editable"
            :project-id="project.id"
            :project-type="project.type"
            :type="PmsWorkItemType.DEFECT"
          />
        </Tabs.TabPane>
        <Tabs.TabPane key="gantt" tab="甘特图">
          <ProjectGantt
            v-if="hasVisited('gantt')"
            v-show="activeTab === 'gantt'"
            :editable="editable"
            :project-id="project.id"
            :project-type="project.type"
          />
        </Tabs.TabPane>
        <Tabs.TabPane v-if="agileProject" key="worklog" tab="工时">
          <ProjectWorkLog
            v-if="hasVisited('worklog')"
            v-show="activeTab === 'worklog'"
            :editable="editable"
            :project-id="project.id"
            :project-type="project.type"
          />
        </Tabs.TabPane>
      </Tabs>
    </Spin>
  </Page>
</template>
