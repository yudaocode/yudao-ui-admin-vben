<!-- 示例分类树表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus';

import type { Demo02CategoryRespVO } from '#/api/infra/demo/demo02';

import { h, onMounted, reactive, ref } from 'vue';

import { confirm, ContentWrap, Page, useVbenModal } from '@vben/common-ui';
import { Download, Plus } from '@vben/icons';
import { useTableToolbar, VbenVxeTableToolbar } from '@vben/plugins/vxe-table';
import { cloneDeep, download, formatDateTime, isEmpty } from '@vben/utils';

import {
  ElButton,
  ElDatePicker,
  ElForm,
  ElFormItem,
  ElInput,
  ElLoading,
  ElMessage,
} from 'element-plus';

import { VxeColumn, VxeTable } from '#/adapter/vxe-table';
import {
  deleteDemo02Category,
  exportDemo02Category,
  getDemo02CategoryList,
} from '#/api/infra/demo/demo02';
import { $t } from '#/locales';

import Demo02CategoryForm from './modules/form.vue';

const loading = ref(true);
const list = ref<any[]>([]); // 树列表的数据

const queryParams = reactive({
  name: undefined,
  parentId: undefined,
  createTime: undefined,
});
const queryFormRef = ref<FormInstance>();
const exportLoading = ref(false);

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true;
  try {
    const params = cloneDeep(queryParams) as any;
    if (params.createTime && Array.isArray(params.createTime)) {
      params.createTime = (params.createTime as string[]).join(',');
    }
    list.value = await getDemo02CategoryList(params);
  } finally {
    loading.value = false;
  }
}

/** 搜索列表 */
function handleQuery() {
  handleRefresh();
}

/** 重置搜索条件 */
function handleReset() {
  queryFormRef.value?.resetFields();
  handleQuery();
}

const [FormModal, formModalApi] = useVbenModal({
  connectedComponent: Demo02CategoryForm,
  destroyOnClose: true,
});

/** 新增或编辑示例分类 */
function handleForm(id?: number, parentId?: number) {
  formModalApi.setData({ id, parentId }).open();
}

/** 删除示例分类 */
async function handleDelete(row: Demo02CategoryRespVO) {
  try {
    await confirm($t('ui.actionMessage.deleteConfirm', [row.id]));
  } catch {
    return;
  }
  const loadingInstance = ElLoading.service({
    text: $t('ui.actionMessage.deleting', [row.id]),
  });
  try {
    // 发起删除
    await deleteDemo02Category(row.id);
    ElMessage.success($t('ui.actionMessage.deleteSuccess', [row.id]));
    // 刷新列表
    await handleRefresh();
  } finally {
    loadingInstance.close();
  }
}

/** 导出示例分类 */
async function handleExport() {
  try {
    exportLoading.value = true;
    const data = await exportDemo02Category(queryParams);
    download.excel(data, '示例分类.xls');
  } finally {
    exportLoading.value = false;
  }
}

const isExpanded = ref(true); // 是否展开全部

/** 展开或折叠全部示例分类 */
function handleToggleExpandAll() {
  isExpanded.value = !isExpanded.value;
  tableRef.value?.setAllTreeExpand(isExpanded.value);
}

const { hiddenSearchBar, tableToolbarRef, tableRef } = useTableToolbar();
function setTableToolbarRef(el: any) {
  tableToolbarRef.value = el;
}

function setTableRef(el: any) {
  tableRef.value = el;
}

/** 初始化 */
onMounted(handleRefresh);
</script>

<template>
  <Page auto-content-height>
    <FormModal @success="handleRefresh" />

    <ContentWrap v-if="!hiddenSearchBar">
      <!-- 搜索工作栏 -->
      <ElForm :model="queryParams" ref="queryFormRef" inline>
        <ElFormItem label="名字">
          <ElInput
            v-model="queryParams.name"
            placeholder="请输入名字"
            clearable
            @keyup.enter="handleQuery"
            class="!w-[240px]"
          />
        </ElFormItem>
        <ElFormItem label="父级编号">
          <ElInput
            v-model="queryParams.parentId"
            placeholder="请输入父级编号"
            clearable
            @keyup.enter="handleQuery"
            class="!w-[240px]"
          />
        </ElFormItem>
        <ElFormItem label="创建时间">
          <ElDatePicker
            v-model="queryParams.createTime"
            type="daterange"
            value-format="YYYY-MM-DD HH:mm:ss"
            :default-time="[new Date('1 00:00:00'), new Date('1 23:59:59')]"
            range-separator="至"
            start-placeholder="开始日期"
            end-placeholder="结束日期"
            class="!w-[240px]"
          />
        </ElFormItem>
        <ElFormItem>
          <ElButton class="ml-2" @click="handleReset"> 重置 </ElButton>
          <ElButton class="ml-2" @click="handleQuery" type="primary">
            搜索
          </ElButton>
        </ElFormItem>
      </ElForm>
    </ContentWrap>

    <!-- 列表 -->
    <ContentWrap title="示例分类">
      <template #extra>
        <VbenVxeTableToolbar
          :ref="setTableToolbarRef"
          v-model:hidden-search="hiddenSearchBar"
        >
          <ElButton @click="handleToggleExpandAll" class="mr-2">
            {{ isExpanded ? '收缩' : '展开' }}
          </ElButton>
          <ElButton
            class="ml-2"
            :icon="h(Plus)"
            type="primary"
            @click="handleForm()"
            v-access:code="['infra:demo02-category:create']"
          >
            {{ $t('ui.actionTitle.create', ['示例分类']) }}
          </ElButton>
          <ElButton
            :icon="h(Download)"
            type="primary"
            class="ml-2"
            :loading="exportLoading"
            @click="handleExport"
            v-access:code="['infra:demo02-category:export']"
          >
            {{ $t('ui.actionTitle.export') }}
          </ElButton>
        </VbenVxeTableToolbar>
      </template>
      <VxeTable
        :ref="setTableRef"
        :data="list"
        :tree-config="{
          parentField: 'parentId',
          rowField: 'id',
          transform: true,
          expandAll: true,
          reserve: true,
        }"
        show-overflow
        :loading="loading"
      >
        <VxeColumn field="id" title="编号" align="center" />
        <VxeColumn field="name" title="名字" align="center" tree-node />
        <VxeColumn field="parentId" title="父级编号" align="center" />
        <VxeColumn field="createTime" title="创建时间" align="center">
          <template #default="{ row }">
            {{ formatDateTime(row.createTime) }}
          </template>
        </VxeColumn>
        <VxeColumn field="operation" title="操作" align="center">
          <template #default="{ row }">
            <ElButton
              size="small"
              type="primary"
              link
              @click="handleForm(undefined, row.id)"
              v-access:code="['infra:demo02-category:create']"
            >
              新增下级
            </ElButton>
            <ElButton
              size="small"
              type="primary"
              link
              @click="handleForm(row.id)"
              v-access:code="['infra:demo02-category:update']"
            >
              {{ $t('ui.actionTitle.edit') }}
            </ElButton>
            <ElButton
              size="small"
              type="danger"
              link
              class="ml-2"
              :disabled="!isEmpty(row?.children)"
              @click="handleDelete(row)"
              v-access:code="['infra:demo02-category:delete']"
            >
              {{ $t('ui.actionTitle.delete') }}
            </ElButton>
          </template>
        </VxeColumn>
      </VxeTable>
    </ContentWrap>
  </Page>
</template>
