<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { PmsProjectGroupRespVO } from '#/api/pms/pm/project/group';

import { nextTick, onBeforeUnmount, ref, watch } from 'vue';

import { useAccess } from '@vben/access';
import { useVbenModal } from '@vben/common-ui';
import { PmsProjectGroupType } from '@vben/constants';
import { IconifyIcon } from '@vben/icons';

import { ElButton, ElMessage, ElTooltip } from 'element-plus';
import Sortable from 'sortablejs';

import { TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  deleteProjectGroup,
  getProjectGroupList,
  updateProjectGroupSort,
} from '#/api/pms/pm/project/group';

import { useGridColumns } from './data';
import ProjectGroupForm from './project-group-form.vue';

defineOptions({ name: 'PmsProjectGroupList' });

const emit = defineEmits<{ success: [] }>();

const { hasAccessByCodes } = useAccess();
const [ProjectGroupFormModal, projectGroupFormModalApi] = useVbenModal({
  destroyOnClose: true,
  connectedComponent: ProjectGroupForm,
});
const sortLoading = ref(false);
const sortChanged = ref(false); // 分组排序是否发生变化
const groupList = ref<PmsProjectGroupRespVO[]>([]);
const gridWrapperRef = ref<HTMLElement>();
let sortable: Sortable | undefined; // 表格拖拽实例

/** 刷新列表 */
function handleRefresh() {
  return gridApi.query();
}

/** 新增或编辑项目分组 */
function handleForm(group?: PmsProjectGroupRespVO) {
  projectGroupFormModalApi.setData(group).open();
}

/** 分组表单提交成功 */
async function handleFormSuccess() {
  await handleRefresh();
  emit('success');
}

/** 保存项目分组排序 */
async function handleSaveSort() {
  sortLoading.value = true;
  try {
    // 提交请求
    await updateProjectGroupSort(
      groupList.value.map((group, index) => ({ id: group.id!, sort: index })),
    );
    ElMessage.success('保存排序成功');
    emit('success');
    modalApi.close();
  } finally {
    sortLoading.value = false;
  }
}

/** 删除项目分组 */
async function handleDelete(id: number) {
  await deleteProjectGroup(id);
  ElMessage.success('删除成功');
  await handleRefresh();
  emit('success');
}

const [Grid, gridApi] = useVbenVxeGrid({
  gridOptions: {
    columns: useGridColumns(),
    height: 440,
    pagerConfig: { enabled: false },
    proxyConfig: {
      autoLoad: false,
      ajax: {
        query: async () => {
          const list = await getProjectGroupList();
          groupList.value = list;
          sortChanged.value = false;
          return {
            list,
            total: list.length,
          };
        },
      },
    },
    rowConfig: {
      keyField: 'id',
      isHover: true,
    },
    toolbarConfig: { enabled: false },
  } as VxeTableGridOptions<PmsProjectGroupRespVO>,
});

/** 初始化表格拖拽排序 */
function initSortable() {
  sortable?.destroy();
  const tableBody = gridWrapperRef.value?.querySelector(
    '.vxe-table--body tbody',
  );
  if (!tableBody) {
    return;
  }
  sortable = Sortable.create(tableBody as HTMLElement, {
    animation: 150,
    disabled: !hasAccessByCodes(['pms:pm:project-group:update']),
    handle: '.drag-handle',
    onEnd: ({ newIndex, oldIndex }) => {
      if (
        oldIndex === undefined ||
        newIndex === undefined ||
        oldIndex === newIndex
      ) {
        return;
      }
      groupList.value.splice(
        newIndex,
        0,
        groupList.value.splice(oldIndex, 1)[0]!,
      );
      sortChanged.value = true;
    },
  });
}

watch(
  groupList,
  async () => {
    await nextTick();
    initSortable();
  },
  { flush: 'post' },
);

/** 销毁拖拽实例 */
function destroySortable() {
  sortable?.destroy();
  sortable = undefined;
}

const [Modal, modalApi] = useVbenModal({
  class: 'w-[760px]',
  footer: false,
  onClosed() {
    destroySortable();
  },
  onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      return;
    }
    handleRefresh();
  },
});

/** 卸载 */
onBeforeUnmount(destroySortable);
</script>

<template>
  <Modal title="管理分组">
    <!-- 分组说明与操作 -->
    <div class="mb-4 flex items-center justify-between">
      <div class="text-[13px] text-muted-foreground">
        项目分组是个人视图，不会影响其他项目成员
      </div>
      <ElButton
        v-access:code="['pms:pm:project-group:create']"
        type="primary"
        @click="handleForm()"
      >
        新增分组
      </ElButton>
    </div>

    <!-- 分组列表 -->
    <div ref="gridWrapperRef">
      <Grid>
        <template #sort>
          <ElTooltip content="拖动排序" placement="top">
            <IconifyIcon
              class="drag-handle cursor-move text-muted-foreground"
              icon="lucide:grip-vertical"
            />
          </ElTooltip>
        </template>
        <template #actions="{ row }">
          <TableAction
            v-if="row.type === PmsProjectGroupType.CUSTOM"
            :actions="[
              {
                label: '编辑',
                type: 'primary',
                link: true,
                auth: ['pms:pm:project-group:update'],
                onClick: () => handleForm(row),
              },
              {
                label: '删除',
                type: 'danger',
                link: true,
                auth: ['pms:pm:project-group:delete'],
                popConfirm: {
                  title: '是否确认删除该分组？',
                  confirm: handleDelete.bind(null, row.id!),
                },
              },
            ]"
          />
        </template>
      </Grid>
    </div>
    <div class="mt-4 flex justify-end gap-2">
      <ElButton
        v-access:code="['pms:pm:project-group:update']"
        :disabled="!sortChanged"
        :loading="sortLoading"
        type="primary"
        @click="handleSaveSort"
      >
        保存排序
      </ElButton>
      <ElButton @click="modalApi.close()">关闭</ElButton>
    </div>

    <!-- 表单弹窗 -->
    <ProjectGroupFormModal @success="handleFormSuccess" />
  </Modal>
</template>
