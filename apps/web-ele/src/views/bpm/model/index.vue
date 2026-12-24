<!-- 流程模型列表页 -->
<script lang="ts" setup>
import type { ModelCategoryInfo } from '#/api/bpm/model';

import {
  onActivated,
  onMounted,
  reactive,
  ref,
  useTemplateRef,
  watch,
} from 'vue';

import { useAccess } from '@vben/access';
import { Page, useVbenModal } from '@vben/common-ui';
import { CommonStatusEnum } from '@vben/constants';
import { IconifyIcon } from '@vben/icons';
import { cloneDeep } from '@vben/utils';

import { useSortable } from '@vueuse/integrations/useSortable';
import {
  ElButton,
  ElCard,
  ElDropdown,
  ElDropdownItem,
  ElDropdownMenu,
  ElInput,
  ElMessage,
} from 'element-plus';

import {
  getSimpleCategoryList,
  updateCategorySortBatch,
} from '#/api/bpm/category';
import { getModelList } from '#/api/bpm/model';
import { router } from '#/router';

import { CategoryForm } from '../category/components';
import CategoryDraggableModel from './modules/category-draggable-model.vue';
import ModelImportForm from './modules/import-form.vue';

const [CategoryFormModal, categoryFormModalApi] = useVbenModal({
  connectedComponent: CategoryForm,
  destroyOnClose: true,
});

const [ImportModal, importModalApi] = useVbenModal({
  connectedComponent: ModelImportForm,
  destroyOnClose: true,
});

const { hasAccessByCodes } = useAccess();
const hasImportPermission = hasAccessByCodes(['bpm:model:import']);

const queryParams = reactive({
  name: '',
});
const modelListSpinning = ref(false);
const initialized = ref(false); // 是否已完成首次加载，完成前 onActivated 不重复加载

const saveSortLoading = ref(false);
const categoryGroup = ref<ModelCategoryInfo[]>([]); // 按照 category 分组的数据
const originalData = ref<ModelCategoryInfo[]>([]); // 未排序前的原始数据

const sortable = useTemplateRef<HTMLElement>('categoryGroupRef'); // 可以排序元素的容器
const sortableInstance = ref<any>(null); // 排序引用，以便后续启用或禁用排序
const isCategorySorting = ref(false);

/** 刷新列表 */
async function handleRefresh() {
  modelListSpinning.value = true;
  try {
    const modelList = await getModelList(queryParams.name);
    const categoryList = await getSimpleCategoryList(CommonStatusEnum.ENABLE);
    // 按照 category 聚合
    categoryGroup.value = categoryList.map((category: any) => ({
      ...category,
      modelList: modelList.filter(
        (model: any) => model.categoryName === category.name,
      ),
    }));
    // 重置排序实例
    sortableInstance.value = null;
  } finally {
    modelListSpinning.value = false;
  }
}

/** 新增流程模型 */
function handleCreate() {
  router.push({
    name: 'BpmModelCreate',
  });
}

/** 导入模型 */
function handleImportClick() {
  importModalApi.open();
}

/** 处理下拉菜单命令 */
function handleCommand(command: string) {
  if (command === 'handleCategoryAdd') {
    // 打开新建流程分类弹窗
    categoryFormModalApi.open();
  } else if (command === 'handleCategorySort') {
    originalData.value = cloneDeep(categoryGroup.value);
    isCategorySorting.value = true;
    // 如果排序实例不存在，则初始化
    if (sortableInstance.value) {
      // 已存在实例，则启用排序功能
      sortableInstance.value.option('disabled', false);
    } else {
      sortableInstance.value = useSortable(sortable, categoryGroup, {
        disabled: false, // 启用排序
      });
    }
  }
}

/** 取消分类排序 */
function handleCategorySortCancel() {
  // 恢复初始数据
  categoryGroup.value = cloneDeep(originalData.value);
  isCategorySorting.value = false;
  // 直接禁用排序功能
  if (sortableInstance.value) {
    sortableInstance.value.option('disabled', true);
  }
}

/** 提交分类排序 */
async function handleCategorySortSubmit() {
  saveSortLoading.value = true;
  try {
    // 保存排序逻辑
    const ids = categoryGroup.value.map((item: any) => item.id);
    await updateCategorySortBatch(ids);
    ElMessage.success('分类排序成功');
  } finally {
    saveSortLoading.value = false;
  }
  isCategorySorting.value = false;
  // 刷新列表
  await handleRefresh();
  // 禁用排序功能
  if (sortableInstance.value) {
    sortableInstance.value.option('disabled', true);
  }
}

watch(
  () => isCategorySorting.value,
  (newValue) => {
    if (sortableInstance.value) {
      if (newValue) {
        // 启用排序功能
        sortableInstance.value.option('disabled', false);
      } else {
        // 禁用排序功能
        sortableInstance.value.option('disabled', true);
      }
    }
  },
);

/** 初始化 */
onMounted(async () => {
  try {
    await handleRefresh();
  } finally {
    initialized.value = true;
  }
});

/** 页面激活时刷新 */
onActivated(() => {
  if (!initialized.value) {
    return;
  }
  handleRefresh();
});
</script>

<template>
  <Page auto-content-height>
    <ElCard
      body-style="padding: 10px"
      class="mb-4"
      v-loading="modelListSpinning"
    >
      <template #header>
        <div class="flex items-center justify-between">
          <span>流程模型</span>
          <div v-if="!isCategorySorting">
            <ElInput
              v-model="queryParams.name"
              placeholder="搜索流程"
              clearable
              @keyup.enter="handleRefresh"
              class="!w-60"
            />
            <ElButton
              v-if="hasAccessByCodes(['bpm:model:create'])"
              class="ml-2"
              type="primary"
              @click="handleCreate"
            >
              <IconifyIcon icon="lucide:plus" /> 新建模型
            </ElButton>
            <ElButton
              v-if="hasImportPermission"
              class="ml-2"
              @click="handleImportClick"
            >
              <IconifyIcon icon="lucide:upload" /> 导入模型
            </ElButton>
            <ElDropdown class="ml-2" placement="bottom-end" trigger="click">
              <ElButton>
                <div class="flex items-center justify-center">
                  <IconifyIcon icon="lucide:settings" />
                </div>
              </ElButton>
              <template #dropdown>
                <ElDropdownMenu>
                  <ElDropdownItem @click="handleCommand('handleCategoryAdd')">
                    <div class="flex items-center gap-1">
                      <IconifyIcon icon="lucide:plus" />
                      新建分类
                    </div>
                  </ElDropdownItem>
                  <ElDropdownItem @click="handleCommand('handleCategorySort')">
                    <div class="flex items-center gap-1">
                      <IconifyIcon icon="lucide:align-start-vertical" />
                      分类排序
                    </div>
                  </ElDropdownItem>
                </ElDropdownMenu>
              </template>
            </ElDropdown>
          </div>
          <div class="flex h-full items-center justify-between" v-else>
            <ElButton @click="handleCategorySortCancel" class="mr-3">
              取 消
            </ElButton>
            <ElButton
              type="primary"
              :loading="saveSortLoading"
              @click="handleCategorySortSubmit"
            >
              保存排序
            </ElButton>
          </div>
        </div>
      </template>

      <!-- 按照分类，展示其所属的模型列表 -->
      <div class="px-3" ref="categoryGroupRef">
        <CategoryDraggableModel
          v-for="(element, index) in categoryGroup"
          :class="isCategorySorting ? 'cursor-move' : ''"
          :key="element.id"
          :category-info="element"
          :is-category-sorting="isCategorySorting"
          :is-first="index === 0"
          @success="handleRefresh"
        />
      </div>
    </ElCard>

    <!-- 流程分类表单弹窗 -->
    <CategoryFormModal @success="handleRefresh" />
    <!-- 导入弹窗 -->
    <ImportModal @success="handleRefresh" />
  </Page>
</template>
