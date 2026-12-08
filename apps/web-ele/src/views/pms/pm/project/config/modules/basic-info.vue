<script lang="ts" setup>
import type { PmsProjectRespVO } from '#/api/pms/pm/project';

import { useRouter } from 'vue-router';

import { confirm, useVbenModal } from '@vben/common-ui';
import { DICT_TYPE } from '@vben/constants';
import { getDictLabel } from '@vben/hooks';

import {
  ElButton,
  ElDescriptions,
  ElDescriptionsItem,
  ElDivider,
  ElMessage,
} from 'element-plus';

import { archiveProject, recycleProject } from '#/api/pms/pm/project';
import { formatPmsDate } from '#/views/pms/pm/utils/format';

import ProjectForm from '../../components/project-form.vue';

defineOptions({ name: 'PmsProjectBasicInfo' });

const props = defineProps<{
  editable: boolean;
  project: PmsProjectRespVO;
}>();

const emit = defineEmits<{ success: [] }>(); // 项目更新成功事件

const { push } = useRouter(); // 路由操作

const [ProjectFormModal, projectFormModalApi] = useVbenModal({
  destroyOnClose: true,
  connectedComponent: ProjectForm,
});

/** 归档项目 */
async function handleArchive() {
  try {
    await confirm('归档后将不能继续操作项目中的数据，确认归档该项目吗？');
  } catch {
    return;
  }
  await archiveProject(props.project.id);
  ElMessage.success('项目已归档');
  await push({ name: 'PmsProjectArchive' });
}

/** 将项目移入回收站 */
async function handleRecycle() {
  try {
    await confirm('确认将该项目移入回收站吗？');
  } catch {
    return;
  }
  await recycleProject(props.project.id);
  ElMessage.success('项目已移入回收站');
  await push({ name: 'PmsProjectRecycle' });
}
</script>

<template>
  <div>
    <!-- 基本信息标题与操作 -->
    <div class="mb-4 flex items-center justify-between gap-4">
      <h3 class="m-0 text-lg font-semibold">项目基本信息</h3>
      <ElButton
        v-if="project.adminStatus && editable"
        v-access:code="['pms:pm:project:update']"
        type="primary"
        @click="
          projectFormModalApi
            .setData({ formType: 'update', id: project.id })
            .open()
        "
      >
        编辑项目
      </ElButton>
    </div>

    <!-- 项目基础字段 -->
    <ElDescriptions :column="2" border>
      <ElDescriptionsItem label="项目名称">
        {{ project.name }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="项目类型">
        {{ getDictLabel(DICT_TYPE.PMS_PROJECT_TYPE, project.type) || '-' }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="项目周期">
        {{ project.startTime ? formatPmsDate(project.startTime) : '未设置' }}
        至
        {{ project.endTime ? formatPmsDate(project.endTime) : '未设置' }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="可见范围">
        {{ project.openStatus ? '公开项目' : '私有项目' }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="项目描述" :span="2">
        {{ project.description || '暂无项目描述' }}
      </ElDescriptionsItem>
    </ElDescriptions>

    <!-- 项目生命周期管理 -->
    <template v-if="project.adminStatus && editable">
      <ElDivider content-position="left">项目管理</ElDivider>
      <div class="flex items-center justify-between gap-4">
        <div>
          <div class="font-semibold">归档项目</div>
          <div
            class="mt-1 text-[13px] leading-5 text-[var(--el-text-color-secondary)]"
          >
            归档后项目只允许查看，不能继续维护项目中的迭代和工作项。
          </div>
        </div>
        <ElButton
          v-access:code="['pms:pm:project:update']"
          @click="handleArchive"
        >
          归档
        </ElButton>
      </div>
      <ElDivider />
      <div class="flex items-center justify-between gap-4">
        <div>
          <div class="font-semibold">移入回收站</div>
          <div
            class="mt-1 text-[13px] leading-5 text-[var(--el-text-color-secondary)]"
          >
            项目进入回收站后不可访问；只有项目拥有者可以在回收站彻底删除。
          </div>
        </div>
        <ElButton
          v-access:code="['pms:pm:project:update']"
          type="danger"
          @click="handleRecycle"
        >
          移入回收站
        </ElButton>
      </div>
    </template>

    <!-- 项目表单 -->
    <ProjectFormModal @success="emit('success')" />
  </div>
</template>
