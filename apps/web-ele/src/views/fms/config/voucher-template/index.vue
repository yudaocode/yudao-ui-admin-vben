<!-- 凭证模板列表页 -->
<script lang="ts" setup>
import type { FmsVoucherTemplateRespVO } from '#/api/fms/config/voucher-template';
import type { FmsVoucherTemplateCategoryRespVO } from '#/api/fms/config/voucher-template-category';

import { computed, onActivated, ref, watch } from 'vue';
import { useRouter } from 'vue-router';

import { useAccess } from '@vben/access';
import { confirm, DocAlert, Page, useVbenModal } from '@vben/common-ui';
import { IconifyIcon } from '@vben/icons';

import {
  ElButton,
  ElCard,
  ElMessage,
  ElTable,
  ElTableColumn,
  ElTag,
  ElTooltip,
} from 'element-plus';

import {
  deleteVoucherTemplate,
  getVoucherTemplateList,
} from '#/api/fms/config/voucher-template';
import {
  deleteVoucherTemplateCategory,
  getSimpleVoucherTemplateCategoryList,
} from '#/api/fms/config/voucher-template-category';
import { $t } from '#/locales';
import { useFmsStore } from '#/views/fms/store/fms';

import CategoryForm from './modules/category-form.vue';

defineOptions({ name: 'FmsVoucherTemplate' });

const { hasAccessByCodes } = useAccess();
const router = useRouter();
const fmsStore = useFmsStore();

const [CategoryFormModal, categoryFormModalApi] = useVbenModal({
  connectedComponent: CategoryForm,
  destroyOnClose: true,
});

const loading = ref(true);
const templates = ref<FmsVoucherTemplateRespVO[]>([]);
const categories = ref<FmsVoucherTemplateCategoryRespVO[]>([]);
const currentCategory = ref<FmsVoucherTemplateCategoryRespVO>();

const accountSetId = computed(() => fmsStore.getAccountSetId);
const currentTemplates = computed(() =>
  templates.value.filter(
    (item) => item.categoryId === currentCategory.value?.id,
  ),
);

/** 刷新列表 */
async function handleRefresh() {
  if (!accountSetId.value) {
    templates.value = [];
    categories.value = [];
    currentCategory.value = undefined;
    loading.value = false;
    return;
  }
  loading.value = true;
  try {
    [templates.value, categories.value] = await Promise.all([
      getVoucherTemplateList(accountSetId.value),
      getSimpleVoucherTemplateCategoryList(accountSetId.value),
    ]);
    currentCategory.value =
      categories.value.find((item) => item.id === currentCategory.value?.id) ||
      categories.value[0];
  } finally {
    loading.value = false;
  }
}

/** 统计分类下的模板数 */
function getCategoryTemplateCount(categoryId?: number) {
  return templates.value.filter((item) => item.categoryId === categoryId)
    .length;
}

/** 新增或编辑模板分类 */
function handleCategoryForm(row?: FmsVoucherTemplateCategoryRespVO) {
  if (!accountSetId.value) {
    return;
  }
  categoryFormModalApi
    .setData({ accountSetId: accountSetId.value, row })
    .open();
}

/** 删除模板分类 */
async function handleDeleteCategory(row: FmsVoucherTemplateCategoryRespVO) {
  if (!accountSetId.value) {
    return;
  }
  try {
    await confirm(`确认删除凭证模板分类“${row.name}”吗？`);
    await deleteVoucherTemplateCategory(accountSetId.value, row.id!);
    ElMessage.success($t('ui.actionMessage.deleteSuccess'));
    await handleRefresh();
  } catch {
    // 取消删除
  }
}

/** 编辑凭证模板：复用录凭证页的分录编辑和校验 */
function handleEditTemplate(row: FmsVoucherTemplateRespVO) {
  router.push({
    name: 'FmsVoucherTemplateEdit',
    query: { templateId: row.id },
  });
}

/** 删除凭证模板 */
async function handleDeleteTemplate(row: FmsVoucherTemplateRespVO) {
  if (!accountSetId.value) {
    return;
  }
  try {
    await confirm(`确认删除凭证模板“${row.name}”吗？`);
    await deleteVoucherTemplate(accountSetId.value, row.id!);
    ElMessage.success($t('ui.actionMessage.deleteSuccess'));
    await handleRefresh();
  } catch {
    // 取消删除
  }
}

watch(accountSetId, handleRefresh, { immediate: true });
onActivated(handleRefresh);
</script>

<template>
  <Page>
    <template #doc>
      <DocAlert
        title="【设置】凭证字、常用摘要、凭证模板"
        url="https://doc.iocoder.cn/fms/config/voucher/"
      />
    </template>
    <CategoryFormModal @success="handleRefresh" />

    <div class="grid grid-cols-[320px_minmax(0,1fr)] gap-4">
      <!-- 凭证模板分类 -->
      <ElCard>
        <div class="mb-4 flex items-center justify-between">
          <span class="text-[16px] font-bold">凭证模板分类</span>
          <ElButton
            v-if="
              fmsStore.isAccountSetWritable &&
              hasAccessByCodes(['fms:config:voucher-template-category:create'])
            "
            plain
            type="primary"
            @click="handleCategoryForm()"
          >
            <IconifyIcon class="mr-1" icon="lucide:plus" /> 新增
          </ElButton>
        </div>
        <div v-loading="loading">
          <div
            v-for="item in categories"
            :key="item.id"
            class="flex cursor-pointer items-center justify-between rounded-md px-2 py-1.5"
            :class="
              item.id === currentCategory?.id
                ? 'bg-primary/10 text-primary'
                : 'hover:bg-accent'
            "
            @click="currentCategory = item"
          >
            <div class="flex min-w-0 items-center">
              <span class="truncate">{{ item.name }}</span>
              <ElTag class="ml-1.5" size="small">
                {{ getCategoryTemplateCount(item.id) }}
              </ElTag>
            </div>
            <div
              v-if="fmsStore.isAccountSetWritable"
              class="ml-1 flex shrink-0"
            >
              <ElTooltip
                v-if="
                  hasAccessByCodes([
                    'fms:config:voucher-template-category:update',
                  ])
                "
                content="编辑"
                placement="top"
              >
                <ElButton
                  link
                  size="small"
                  type="primary"
                  @click.stop="handleCategoryForm(item)"
                >
                  <IconifyIcon icon="lucide:pencil" />
                </ElButton>
              </ElTooltip>
              <ElTooltip
                v-if="
                  hasAccessByCodes([
                    'fms:config:voucher-template-category:delete',
                  ])
                "
                content="删除"
                placement="top"
              >
                <ElButton
                  link
                  size="small"
                  type="danger"
                  @click.stop="handleDeleteCategory(item)"
                >
                  <IconifyIcon icon="lucide:trash-2" />
                </ElButton>
              </ElTooltip>
            </div>
          </div>
        </div>
      </ElCard>

      <!-- 凭证模板 -->
      <ElCard class="min-w-0">
        <div class="mb-4 text-[16px] font-bold">凭证模板</div>
        <ElTable
          v-loading="loading"
          :data="currentTemplates"
          :empty-text="currentCategory ? '暂无凭证模板' : '请选择凭证模板分类'"
          stripe
        >
          <ElTableColumn
            label="模板名称"
            min-width="260"
            prop="name"
            show-overflow-tooltip
          />
          <ElTableColumn align="center" label="分录数" width="100">
            <template #default="{ row }">{{ row.entries.length }}</template>
          </ElTableColumn>
          <ElTableColumn align="center" label="操作" width="120">
            <template #default="{ row }">
              <ElButton
                v-if="
                  fmsStore.isAccountSetWritable &&
                  hasAccessByCodes(['fms:config:voucher-template:update'])
                "
                link
                type="primary"
                @click="handleEditTemplate(row as FmsVoucherTemplateRespVO)"
              >
                编辑
              </ElButton>
              <ElButton
                v-if="
                  fmsStore.isAccountSetWritable &&
                  hasAccessByCodes(['fms:config:voucher-template:delete'])
                "
                link
                type="danger"
                @click="handleDeleteTemplate(row as FmsVoucherTemplateRespVO)"
              >
                删除
              </ElButton>
            </template>
          </ElTableColumn>
        </ElTable>
      </ElCard>
    </div>
  </Page>
</template>
