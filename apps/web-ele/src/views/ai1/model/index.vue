<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { AiModelApi } from '#/api/ai1/model';
import type { AiModelProviderApi } from '#/api/ai1/model/provider';

import { computed, ref } from 'vue';

import { useAccess } from '@vben/access';
import { alert, DocAlert, Page, useVbenModal } from '@vben/common-ui';
import { CommonStatusEnum } from '@vben/constants';
import { IconifyIcon } from '@vben/icons';

import { ElAvatar, ElCard, ElEmpty, ElLoading, ElMessage } from 'element-plus';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import { deleteModel, getModelPage, testModel } from '#/api/ai1/model';
import { $t } from '#/locales';

import { useModelGridColumns, useModelGridFormSchema } from './data';
import ModelForm from './modules/model-form.vue';
import ModelImportForm from './modules/model-import-form.vue';
import ProviderList from './modules/provider-list.vue';

/** API 模型列表：左侧模型供应商，右侧选中供应商下的模型 */
defineOptions({ name: 'AiModel' });

const { hasAccessByCodes } = useAccess();

const [FormModal, formModalApi] = useVbenModal({
  connectedComponent: ModelForm,
  destroyOnClose: true,
});
const [ImportModal, importModalApi] = useVbenModal({
  connectedComponent: ModelImportForm,
  destroyOnClose: true,
});

// ========== 左侧：模型供应商 ==========

const providerLoading = ref(true); // 供应商列表的加载中
const selectedProvider = ref<AiModelProviderApi.Provider>(); // 选中的供应商
const isSelectedProviderEnabled = computed(
  () => selectedProvider.value?.status === CommonStatusEnum.ENABLE,
);

/** 选中的供应商变化或其数据已更新：回到第一页，刷新模型列表 */
function handleProviderChange(provider?: AiModelProviderApi.Provider) {
  selectedProvider.value = provider;
  if (provider) {
    gridApi.reload();
  }
}

// ========== 右侧：模型列表 ==========

/** 刷新表格 */
function handleRefresh() {
  gridApi.query();
}

/** 新增模型：带上选中的供应商 */
function handleCreate() {
  formModalApi
    .setData({
      providerId: selectedProvider.value?.id,
      platform: selectedProvider.value?.platform,
    })
    .open();
}

/** 修改模型 */
function handleEdit(row: AiModelApi.Model) {
  formModalApi.setData({ id: row.id }).open();
}

/** 从选中的供应商导入远程模型 */
function handleImport() {
  importModalApi.setData({ id: selectedProvider.value?.id }).open();
}

/** 验证模型：按类型实际调用一次，展示根因 */
const testingId = ref<number>();
async function handleTest(row: AiModelApi.Model) {
  testingId.value = row.id;
  try {
    const result = await testModel(row.id);
    const detail = `${result.message}${result.elapsedMs === undefined ? '' : `（${result.elapsedMs}ms）`}`;
    if (result.success) {
      ElMessage.success(detail);
    } else {
      await alert(detail, { icon: 'error' });
    }
  } finally {
    testingId.value = undefined;
  }
}

/** 删除模型 */
async function handleDelete(row: AiModelApi.Model) {
  const loadingInstance = ElLoading.service({
    text: $t('ui.actionMessage.deleting', [row.name]),
  });
  try {
    await deleteModel(row.id);
    ElMessage.success($t('ui.actionMessage.deleteSuccess', [row.name]));
    handleRefresh();
  } finally {
    loadingInstance.close();
  }
}

const [Grid, gridApi] = useVbenVxeGrid({
  formOptions: {
    schema: useModelGridFormSchema(),
  },
  gridOptions: {
    columns: useModelGridColumns(),
    height: 'auto',
    keepSource: true,
    proxyConfig: {
      ajax: {
        query: async ({ page }, formValues) => {
          // 按选中的供应商分页
          const providerId = selectedProvider.value?.id;
          if (!providerId) {
            return { list: [], total: 0 };
          }
          return await getModelPage({
            pageNo: page.currentPage,
            pageSize: page.pageSize,
            ...formValues,
            providerId,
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
      search: true,
    },
  } as VxeTableGridOptions<AiModelApi.Model>,
});
</script>

<template>
  <Page auto-content-height>
    <template #doc>
      <DocAlert title="AI 手册" url="https://doc.iocoder.cn/ai/build/" />
      <DocAlert title="AI 模型" url="https://doc.iocoder.cn/ai/model-config/" />
    </template>
    <FormModal @success="handleRefresh" />
    <ImportModal @success="handleRefresh" />

    <div class="flex h-full w-full flex-col gap-4 lg:flex-row">
      <!-- 左侧：模型供应商 -->
      <div class="w-full flex-shrink-0 lg:h-full lg:w-1/4 2xl:w-1/5">
        <ProviderList
          v-model:loading="providerLoading"
          @change="handleProviderChange"
        />
      </div>

      <!-- 右侧：选中供应商下的模型 -->
      <div class="min-h-0 min-w-0 flex-1">
        <ElCard v-if="!selectedProvider" class="h-full" shadow="never">
          <ElEmpty
            v-loading="providerLoading"
            :description="
              providerLoading
                ? '模型供应商加载中'
                : '请先在左侧新增或选择模型供应商'
            "
          />
        </ElCard>
        <div v-show="selectedProvider" class="h-full">
          <Grid table-title="模型列表">
            <template #toolbar-tools>
              <TableAction
                :actions="[
                  {
                    label: '新增模型',
                    type: 'primary',
                    icon: ACTION_ICON.ADD,
                    auth: ['ai1:model:create'],
                    disabled: !isSelectedProviderEnabled,
                    onClick: handleCreate,
                  },
                  {
                    label: '从供应商导入',
                    type: 'success',
                    plain: true,
                    icon: ACTION_ICON.DOWNLOAD,
                    ifShow:
                      hasAccessByCodes(['ai1:model:create']) &&
                      hasAccessByCodes(['ai1:model-provider:update']),
                    onClick: handleImport,
                  },
                ]"
              />
            </template>
            <template #iconUrl="{ row }">
              <ElAvatar
                :size="28"
                shape="square"
                fit="contain"
                :src="row.iconUrl || undefined"
                class="model-icon"
              >
                <IconifyIcon icon="lucide:cpu" class="inline-block" />
              </ElAvatar>
            </template>
            <template #actions="{ row }">
              <TableAction
                :actions="[
                  {
                    label: $t('common.edit'),
                    type: 'primary',
                    link: true,
                    icon: ACTION_ICON.EDIT,
                    auth: ['ai1:model:update'],
                    onClick: handleEdit.bind(null, row),
                  },
                  {
                    label: '验证',
                    type: 'primary',
                    link: true,
                    auth: ['ai1:model:update'],
                    loading: testingId === row.id,
                    disabled: !isSelectedProviderEnabled,
                    onClick: handleTest.bind(null, row),
                  },
                  {
                    label: $t('common.delete'),
                    type: 'danger',
                    link: true,
                    icon: ACTION_ICON.DELETE,
                    auth: ['ai1:model:delete'],
                    popConfirm: {
                      title: $t('ui.actionMessage.deleteConfirm', [row.name]),
                      confirm: handleDelete.bind(null, row),
                    },
                  },
                ]"
              />
            </template>
          </Grid>
        </div>
      </div>
    </div>
  </Page>
</template>

<style scoped>
.model-icon {
  color: hsl(var(--primary));
  background-color: #fff;
  border: 1px solid hsl(var(--border));
}

.model-icon :deep(img) {
  box-sizing: border-box;
  padding: 12%;
  object-fit: contain;
}
</style>
