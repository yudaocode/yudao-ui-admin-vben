<script lang="ts" setup>
import type { Demo03Course } from '#/api/infra/demo/demo03/erp';

import { nextTick, onMounted, reactive, ref, watch } from 'vue';

import { confirm, ContentWrap, useVbenModal } from '@vben/common-ui';
import { IconifyIcon } from '@vben/icons';
import { useTableToolbar, VbenVxeTableToolbar } from '@vben/plugins/vxe-table';
import { formatDateTime, isEmpty } from '@vben/utils';

import { Button, message, Pagination } from 'ant-design-vue';

import { VxeColumn, VxeTable } from '#/adapter/vxe-table';
import {
  deleteDemo03Course,
  deleteDemo03CourseList,
  getDemo03CoursePage,
} from '#/api/infra/demo/demo03/erp';
import { $t } from '#/locales';

import Demo03CourseForm from './demo03-course-form.vue';

const props = defineProps<{
  studentId?: number; // 学生编号（主表的关联字段）
}>();

const [FormModal, formModalApi] = useVbenModal({
  connectedComponent: Demo03CourseForm,
  destroyOnClose: true,
});

/** 创建学生课程 */
function handleCreate() {
  if (!props.studentId) {
    message.warning('请先选择一个学生!');
    return;
  }
  formModalApi.setData({ studentId: props.studentId }).open();
}

/** 编辑学生课程 */
function handleEdit(row: Demo03Course) {
  formModalApi.setData(row).open();
}

/** 删除学生课程 */
async function handleDelete(row: Demo03Course) {
  try {
    await confirm($t('ui.actionMessage.deleteConfirm', [row.id]));
  } catch {
    return;
  }
  const hideLoading = message.loading({
    content: $t('ui.actionMessage.deleting', [row.id]),
    duration: 0,
    key: 'action_process_msg',
  });
  try {
    await deleteDemo03Course(row.id!);
    message.success({
      content: $t('ui.actionMessage.deleteSuccess', [row.id]),
      key: 'action_process_msg',
    });
    await getList();
  } finally {
    hideLoading();
  }
}

/** 批量删除学生课程 */
async function handleDeleteBatch() {
  try {
    await confirm($t('ui.actionMessage.deleteBatchConfirm'));
  } catch {
    return;
  }
  const hideLoading = message.loading({
    content: $t('ui.actionMessage.deleting'),
    duration: 0,
    key: 'action_process_msg',
  });
  try {
    await deleteDemo03CourseList(checkedIds.value);
    checkedIds.value = [];
    message.success($t('ui.actionMessage.deleteSuccess'));
    await getList();
  } finally {
    hideLoading();
  }
}

const checkedIds = ref<number[]>([]);

/** 记录勾选的课程编号 */
function handleRowCheckboxChange({ records }: { records: Demo03Course[] }) {
  checkedIds.value = records.map((item) => item.id!);
}

const loading = ref(true);
const list = ref<Demo03Course[]>([]);
const total = ref(0);
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
});

/** 查询列表 */
async function getList() {
  loading.value = true;
  try {
    if (!props.studentId) {
      // 未选中学生时，清空旧数据
      list.value = [];
      total.value = 0;
      return;
    }
    const data = await getDemo03CoursePage({
      ...queryParams,
      studentId: props.studentId,
    });
    list.value = data.list;
    total.value = data.total;
  } finally {
    loading.value = false;
  }
}

watch(
  () => props.studentId,
  async () => {
    checkedIds.value = [];
    queryParams.pageNo = 1;
    await nextTick();
    await getList();
  },
);

const { tableToolbarRef, tableRef } = useTableToolbar();
function setTableToolbarRef(el: any) {
  tableToolbarRef.value = el;
}

function setTableRef(el: any) {
  tableRef.value = el;
}

/** 初始化 */
onMounted(getList);
</script>

<template>
  <FormModal @success="getList" />
  <div class="h-[600px]">
    <!-- 列表 -->
    <ContentWrap title="学生">
      <template #extra>
        <VbenVxeTableToolbar :ref="setTableToolbarRef" :search="false">
          <Button
            class="ml-2"
            type="primary"
            @click="handleCreate"
            v-access:code="['infra:demo03-student:create']"
          >
            <IconifyIcon icon="lucide:plus" />
            {{ $t('ui.actionTitle.create', ['学生']) }}
          </Button>
          <Button
            type="primary"
            danger
            class="ml-2"
            :disabled="isEmpty(checkedIds)"
            @click="handleDeleteBatch"
            v-access:code="['infra:demo03-student:delete']"
          >
            <IconifyIcon icon="lucide:trash-2" />
            批量删除
          </Button>
        </VbenVxeTableToolbar>
      </template>
      <VxeTable
        :ref="setTableRef"
        :data="list"
        show-overflow
        :loading="loading"
        @checkbox-all="handleRowCheckboxChange"
        @checkbox-change="handleRowCheckboxChange"
      >
        <VxeColumn type="checkbox" width="40" />
        <VxeColumn field="id" title="编号" align="center" />
        <VxeColumn field="studentId" title="学生编号" align="center" />
        <VxeColumn field="name" title="名字" align="center" />
        <VxeColumn field="score" title="分数" align="center" />
        <VxeColumn field="createTime" title="创建时间" align="center">
          <template #default="{ row }">
            {{ formatDateTime(row.createTime) }}
          </template>
        </VxeColumn>
        <VxeColumn field="operation" title="操作" align="center">
          <template #default="{ row }">
            <Button
              size="small"
              type="link"
              @click="handleEdit(row)"
              v-access:code="['infra:demo03-student:update']"
            >
              {{ $t('ui.actionTitle.edit') }}
            </Button>
            <Button
              size="small"
              type="link"
              danger
              class="ml-2"
              @click="handleDelete(row)"
              v-access:code="['infra:demo03-student:delete']"
            >
              {{ $t('ui.actionTitle.delete') }}
            </Button>
          </template>
        </VxeColumn>
      </VxeTable>
      <!-- 分页 -->
      <div class="mt-2 flex justify-end">
        <Pagination
          :total="total"
          v-model:current="queryParams.pageNo"
          v-model:page-size="queryParams.pageSize"
          show-size-changer
          @change="getList"
        />
      </div>
    </ContentWrap>
  </div>
</template>
