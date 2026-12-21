<!-- 商品列表页 -->
<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { ProductSpuRespVO } from '#/api/mall/product/spu';

import { onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import { confirm, DocAlert, Page } from '@vben/common-ui';
import { ProductSpuStatusEnum } from '@vben/constants';
import { download, parseId } from '@vben/utils';

import { ElLoading, ElMessage, ElTabs } from 'element-plus';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  deleteSpu,
  exportSpu,
  getSpuCount,
  getSpuPage,
  updateSpuStatus,
} from '#/api/mall/product/spu';
import { $t } from '#/locales';

import {
  refreshGridRelatedData,
  useGridColumns,
  useGridFormSchema,
} from './data';

const { push } = useRouter();
const route = useRoute();
const tabType = ref(0);
const tabsData = ref([
  {
    name: '出售中',
    type: 0,
    count: 0,
  },
  {
    name: '仓库中',
    type: 1,
    count: 0,
  },
  {
    name: '已售罄',
    type: 2,
    count: 0,
  },
  {
    name: '警戒库存',
    type: 3,
    count: 0,
  },
  {
    name: '回收站',
    type: 4,
    count: 0,
  },
]);

/** 刷新列表 */
async function handleRefresh() {
  await gridApi.query();
  await getTabCount();
}

/** 加载各页签的商品数量 */
async function getTabCount(params?: Record<string, any>) {
  const res = await getSpuCount(params ?? (await gridApi.formApi.getValues()));
  for (const objName in res) {
    const index = Number(objName);
    if (tabsData.value[index]) {
      tabsData.value[index].count = res[objName]!;
    }
  }
}

/** 新增商品 */
function handleCreate() {
  push({ name: 'ProductSpuAdd' });
}

/** 编辑商品 */
function handleEdit(row: ProductSpuRespVO) {
  push({ name: 'ProductSpuEdit', params: { id: row.id } });
}

/** 查看商品详情 */
function handleDetail(row: ProductSpuRespVO) {
  push({ name: 'ProductSpuDetail', params: { id: row.id } });
}

/** 删除商品 */
async function handleDelete(row: ProductSpuRespVO) {
  const loadingInstance = ElLoading.service({
    text: $t('ui.actionMessage.deleting', [row.name]),
  });
  try {
    // 发起删除
    await deleteSpu(row.id!);
    ElMessage.success($t('ui.actionMessage.deleteSuccess', [row.name]));
    // 刷新列表
    await handleRefresh();
  } finally {
    loadingInstance.close();
  }
}

/** 导出商品 */
async function handleExport() {
  const data = await exportSpu({
    ...(await gridApi.formApi.getValues()),
    tabType: Number(tabType.value),
  });
  download.excel(data, '商品.xls');
}

/** 更新商品上下架状态 */
async function handleStatusChange(
  newStatus: number,
  row: ProductSpuRespVO,
): Promise<boolean | undefined> {
  if (row.status! < 0) {
    return false;
  }
  const text = newStatus ? '上架' : '下架';
  try {
    await confirm(`确认要${text + row.name}吗?`);
  } catch {
    return false;
  }
  // 更新状态
  await updateSpuStatus({
    id: row.id!,
    status: newStatus,
  });
  // 提示并返回成功
  ElMessage.success(`${text}成功`);
  return true;
}

/** 移入回收站或恢复到仓库 */
async function handleStatus02Change(row: ProductSpuRespVO, newStatus: number) {
  const text =
    newStatus === ProductSpuStatusEnum.RECYCLE.status
      ? '加入到回收站'
      : '恢复到仓库';
  try {
    await confirm(`确认要"${row.name}"${text}吗？`);
  } catch {
    return;
  }
  const loadingInstance = ElLoading.service({
    text: `正在${text}中...`,
  });
  try {
    await updateSpuStatus({ id: row.id!, status: newStatus });
    ElMessage.success(`${text}成功`);
    await handleRefresh();
  } finally {
    loadingInstance.close();
  }
}

const [Grid, gridApi] = useVbenVxeGrid({
  formOptions: {
    schema: useGridFormSchema(),
  },
  gridOptions: {
    columns: useGridColumns(handleStatusChange),
    height: 'auto',
    keepSource: true,
    proxyConfig: {
      autoLoad: false,
      ajax: {
        query: async ({ page }, formValues) => {
          const result = await getSpuPage({
            pageNo: page.currentPage,
            pageSize: page.pageSize,
            tabType: Number(tabType.value),
            ...formValues,
          });
          void getTabCount(formValues); // 跟随筛选刷新 tab 数量
          return result;
        },
      },
    },
    rowConfig: {
      keyField: 'id',
      isHover: true,
    },
    toolbarConfig: {
      refresh: true,
      search: true,
    },
  } as VxeTableGridOptions<ProductSpuRespVO>,
});

/** 切换页签 */
function onChangeTab(key: number | string) {
  tabType.value = Number(key);
  gridApi.query();
}

/** 初始化 */
onMounted(async () => {
  const categoryList = await refreshGridRelatedData();
  gridApi.formApi.updateSchema([
    { fieldName: 'categoryId', componentProps: { options: categoryList } },
  ]);
  // 解析路由的 categoryId
  if (route.query.categoryId) {
    await gridApi.formApi.setValues({
      categoryId: parseId(route.query.categoryId),
    });
    await gridApi.formApi.submit();
  } else {
    gridApi.query();
  }
});
</script>

<template>
  <Page auto-content-height>
    <template #doc>
      <DocAlert
        title="【商品】商品 SPU 与 SKU"
        url="https://doc.iocoder.cn/mall/product-spu-sku/"
      />
    </template>

    <Grid>
      <template #toolbar-actions>
        <ElTabs v-model="tabType" class="w-full" @tab-change="onChangeTab">
          <ElTabs.TabPane
            v-for="item in tabsData"
            :key="item.type"
            :label="`${item.name} (${item.count})`"
            :name="item.type"
          />
        </ElTabs>
      </template>
      <template #toolbar-tools>
        <TableAction
          :actions="[
            {
              label: $t('ui.actionTitle.create', ['商品']),
              type: 'primary',
              icon: ACTION_ICON.ADD,
              auth: ['product:spu:create'],
              onClick: handleCreate,
            },
            {
              label: $t('ui.actionTitle.export'),
              type: 'primary',
              icon: ACTION_ICON.DOWNLOAD,
              auth: ['product:spu:export'],
              onClick: handleExport,
            },
          ]"
        />
      </template>
      <template #actions="{ row }">
        <TableAction
          :actions="[
            {
              label: $t('common.edit'),
              type: 'primary',
              link: true,
              icon: ACTION_ICON.EDIT,
              auth: ['product:spu:update'],
              onClick: handleEdit.bind(null, row),
            },
            {
              label: $t('common.detail'),
              type: 'primary',
              link: true,
              icon: ACTION_ICON.VIEW,
              onClick: handleDetail.bind(null, row),
            },
            {
              label: $t('common.delete'),
              type: 'danger',
              link: true,
              icon: ACTION_ICON.DELETE,
              auth: ['product:spu:delete'],
              ifShow: () => tabType === 4,
              popConfirm: {
                title: $t('ui.actionMessage.deleteConfirm', [row.name]),
                confirm: handleDelete.bind(null, row),
              },
            },
            {
              label: '恢复',
              ifShow: Number(tabType) === 4,
              type: 'primary',
              link: true,
              icon: ACTION_ICON.EDIT,
              auth: ['product:spu:update'],
              onClick: handleStatus02Change.bind(
                null,
                row,
                ProductSpuStatusEnum.DISABLE.status,
              ),
            },
            {
              label: '回收',
              ifShow: Number(tabType) !== 4,
              type: 'danger',
              link: true,
              icon: ACTION_ICON.EDIT,
              auth: ['product:spu:update'],
              onClick: handleStatus02Change.bind(
                null,
                row,
                ProductSpuStatusEnum.RECYCLE.status,
              ),
            },
          ]"
        />
      </template>
    </Grid>
  </Page>
</template>
