<!-- 产品列表页 -->
<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { IotProductCategoryRespVO } from '#/api/iot/product/category';
import type { IotProductRespVO } from '#/api/iot/product/product';

import { nextTick, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';

import { Page, useVbenModal } from '@vben/common-ui';
import { ProductStatusEnum } from '@vben/constants';
import { IconifyIcon } from '@vben/icons';
import { downloadFileFromBlobPart } from '@vben/utils';

import { ElButton, ElCard, ElInput, ElLoading, ElMessage } from 'element-plus';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import { getSimpleProductCategoryList } from '#/api/iot/product/category';
import {
  deleteProduct,
  exportProduct,
  getProductPage,
} from '#/api/iot/product/product';
import { $t } from '#/locales';

import { ProductForm } from './components';
import { useGridColumns } from './data';
import ProductCardView from './modules/card-view.vue';

const router = useRouter();
const categoryList = ref<IotProductCategoryRespVO[]>([]);
const viewMode = ref<'card' | 'list'>('card');
const cardViewRef = ref();
const queryParams = ref({
  name: '',
  productKey: '',
});

const [FormModal, formModalApi] = useVbenModal({
  connectedComponent: ProductForm,
  destroyOnClose: true,
});

/** 刷新列表 */
function handleRefresh() {
  if (viewMode.value === 'card') {
    cardViewRef.value?.reload();
  } else {
    gridApi.query();
  }
}

/** 搜索列表 */
function handleQuery() {
  if (viewMode.value === 'list') {
    gridApi.formApi.setValues(queryParams.value);
  }
  gridApi.query();
}

/** 重置搜索条件 */
function handleReset() {
  queryParams.value.name = '';
  queryParams.value.productKey = '';
  handleQuery();
}

/** 新增或编辑产品 */
function handleForm(id?: number) {
  formModalApi.setData({ id }).open();
}

/** 查看产品详情 */
function handleDetail(productId: number) {
  router.push({
    name: 'IoTProductDetail',
    params: { id: productId },
  });
}

/** 删除产品 */
async function handleDelete(row: IotProductRespVO) {
  const loadingInstance = ElLoading.service({
    text: $t('ui.actionMessage.deleting', [row.name]),
  });
  try {
    // 发起删除
    await deleteProduct(row.id!);
    ElMessage.success($t('ui.actionMessage.deleteSuccess', [row.name]));
    // 刷新列表
    handleRefresh();
  } finally {
    loadingInstance.close();
  }
}

/** 导出产品 */
async function handleExport() {
  // 发起导出
  const data = await exportProduct(queryParams.value);
  downloadFileFromBlobPart({ fileName: '物联网产品.xls', source: data });
}

/** 打开物模型管理 */
function openThingModel(productId: number) {
  router.push({
    name: 'IoTProductDetail',
    params: { id: productId },
    query: { tab: 'thingModel' },
  });
}

/** 切换视图 */
async function handleViewModeChange(mode: 'card' | 'list') {
  if (viewMode.value === mode) {
    return; // 如果已经是目标视图，不需要切换
  }
  viewMode.value = mode;
  // 等待视图更新后再触发查询
  await nextTick();
  gridApi.query();
}

/** 加载产品分类列表 */
async function loadCategories() {
  categoryList.value = await getSimpleProductCategoryList();
}

const [Grid, gridApi] = useVbenVxeGrid({
  gridOptions: {
    columns: useGridColumns(),
    height: 'auto',
    keepSource: true,
    proxyConfig: {
      ajax: {
        query: async ({ page }) => {
          return await getProductPage({
            pageNo: page.currentPage,
            pageSize: page.pageSize,
            ...queryParams.value,
          });
        },
      },
    },
    rowConfig: {
      keyField: 'id',
      isHover: true,
    },
    toolbarConfig: {
      refresh: true,
    },
  } as VxeTableGridOptions<IotProductRespVO>,
});

const originalQuery = gridApi.query.bind(gridApi); // 包装 gridApi.query() 方法，统一列表视图和卡片视图的查询接口
gridApi.query = async (params?: Record<string, any>) => {
  if (viewMode.value === 'list') {
    return await originalQuery(params);
  } else {
    // 卡片视图：调用卡片组件的 query 方法
    cardViewRef.value?.query();
  }
};

/** 初始化 */
onMounted(() => {
  loadCategories();
});
</script>

<template>
  <Page auto-content-height>
    <FormModal @success="handleRefresh" />

    <!-- 统一搜索工具栏 -->
    <ElCard body-class="!p-4" class="!mb-2">
      <!-- 搜索表单 -->
      <div class="mb-3 flex items-center gap-3">
        <ElInput
          v-model="queryParams.name"
          clearable
          class="w-[220px]"
          placeholder="请输入产品名称"
          @keyup.enter="handleQuery"
        >
          <template #prefix>
            <span class="text-gray-400">产品名称</span>
          </template>
        </ElInput>
        <ElInput
          v-model="queryParams.productKey"
          clearable
          class="w-[220px]"
          placeholder="请输入产品标识"
          @keyup.enter="handleQuery"
        >
          <template #prefix>
            <span class="text-gray-400">ProductKey</span>
          </template>
        </ElInput>
        <ElButton type="primary" @click="handleQuery">
          <IconifyIcon class="mr-1" icon="ant-design:search-outlined" />
          搜索
        </ElButton>
        <ElButton @click="handleReset">
          <IconifyIcon class="mr-1" icon="ant-design:reload-outlined" />
          重置
        </ElButton>
      </div>
      <!-- 操作按钮 -->
      <div class="flex items-center justify-between">
        <TableAction
          :actions="[
            {
              label: $t('ui.actionTitle.create', ['产品']),
              type: 'primary',
              icon: ACTION_ICON.ADD,
              auth: ['iot:product:create'],
              onClick: () => handleForm(),
            },
            {
              label: $t('ui.actionTitle.export'),
              type: 'primary',
              icon: ACTION_ICON.DOWNLOAD,
              auth: ['iot:product:export'],
              onClick: handleExport,
            },
          ]"
        />
        <!-- 视图切换 -->
        <div class="flex gap-1">
          <ElButton
            :type="viewMode === 'card' ? 'primary' : 'default'"
            @click="handleViewModeChange('card')"
          >
            <IconifyIcon icon="ant-design:appstore-outlined" />
          </ElButton>
          <ElButton
            :type="viewMode === 'list' ? 'primary' : 'default'"
            @click="handleViewModeChange('list')"
          >
            <IconifyIcon icon="ant-design:unordered-list-outlined" />
          </ElButton>
        </div>
      </div>
    </ElCard>

    <Grid v-show="viewMode === 'list'" table-title="产品列表">
      <template #actions="{ row }">
        <TableAction
          :actions="[
            {
              label: $t('common.detail'),
              type: 'primary',
              link: true,
              auth: ['iot:product:query'],
              onClick: handleDetail.bind(null, row.id!),
            },
            {
              label: '物模型',
              type: 'primary',
              link: true,
              auth: ['iot:thing-model:query'],
              onClick: openThingModel.bind(null, row.id!),
            },
            {
              label: $t('common.edit'),
              type: 'primary',
              link: true,
              icon: ACTION_ICON.EDIT,
              auth: ['iot:product:update'],
              onClick: () => handleForm(row.id),
            },
            {
              label: $t('common.delete'),
              type: 'danger',
              link: true,
              icon: ACTION_ICON.DELETE,
              auth: ['iot:product:delete'],
              disabled: row.status === ProductStatusEnum.PUBLISHED,
              popConfirm: {
                title: $t('ui.actionMessage.deleteConfirm', [row.name]),
                confirm: handleDelete.bind(null, row),
              },
            },
          ]"
        />
      </template>
    </Grid>

    <!-- 卡片视图 -->
    <ProductCardView
      v-show="viewMode === 'card'"
      ref="cardViewRef"
      :category-list="categoryList"
      :search-params="queryParams"
      @create="handleForm()"
      @delete="handleDelete"
      @detail="handleDetail"
      @edit="(row) => handleForm(row.id)"
      @thing-model="openThingModel"
    />
  </Page>
</template>
