<script lang="ts" setup>
import type { FmsClosingTemplateRespVO } from '#/api/fms/closing/template';
import type { FmsSubjectRespVO } from '#/api/fms/config/subject';

import { computed, ref } from 'vue';

import { useAccess } from '@vben/access';
import { confirm, useVbenModal } from '@vben/common-ui';
import { DICT_TYPE, FMS_CLOSING_TEMPLATE_CATEGORY } from '@vben/constants';
import { getIntDictOptions } from '@vben/hooks';
import { IconifyIcon } from '@vben/icons';

import {
  ElButton,
  ElDropdown,
  ElDropdownItem,
  ElDropdownMenu,
  ElMessage,
  ElTable,
  ElTableColumn,
  ElTabPane,
  ElTabs,
} from 'element-plus';

import {
  deleteClosingTemplate,
  getClosingTemplateList,
} from '#/api/fms/closing/template';
import { $t } from '#/locales';
import { useFmsStore } from '#/views/fms/store/fms';

import TemplateForm from './template-form.vue';

defineOptions({ name: 'FmsClosingTemplateSelect' });

const emit = defineEmits<{
  select: [template?: FmsClosingTemplateRespVO];
}>();

const categoryOptions = getIntDictOptions(
  DICT_TYPE.FMS_CLOSING_TEMPLATE_CATEGORY,
);

/** 弹窗数据 */
interface TemplateSelectData {
  accountSetId: number; // 账套编号
  subjects: FmsSubjectRespVO[]; // 末级科目列表
}

const { hasAccessByCodes } = useAccess();
const fmsStore = useFmsStore();

const loading = ref(false);
const category = ref<number>(FMS_CLOSING_TEMPLATE_CATEGORY.DAILY_EXPENSE); // 当前模板分类
const templates = ref<FmsClosingTemplateRespVO[]>([]); // 结账模板列表

const filteredTemplates = computed(() =>
  templates.value.filter((item) => item.category === category.value),
); // 当前分类的模板列表

const [TemplateFormModal, templateFormModalApi] = useVbenModal({
  connectedComponent: TemplateForm,
  destroyOnClose: true,
});

const [Modal, modalApi] = useVbenModal({
  showCancelButton: false,
  showConfirmButton: false,
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      templates.value = [];
      return;
    }
    category.value = FMS_CLOSING_TEMPLATE_CATEGORY.DAILY_EXPENSE;
    await handleRefresh();
  },
});

/** 刷新结账模板列表 */
async function handleRefresh() {
  const data = modalApi.getData() as TemplateSelectData;
  if (!data?.accountSetId) {
    return;
  }
  loading.value = true;
  try {
    templates.value = await getClosingTemplateList(data.accountSetId);
  } finally {
    loading.value = false;
  }
}

/** 使用结账模板 */
function selectTemplate(template: FmsClosingTemplateRespVO) {
  emit('select', template);
  modalApi.close();
}

/** 处理新增操作 */
function handleCreate(command: 'scheme' | 'template') {
  const data = modalApi.getData() as TemplateSelectData;
  if (!data) {
    return;
  }
  if (command === 'template') {
    templateFormModalApi
      .setData({
        accountSetId: data.accountSetId,
        subjects: data.subjects,
        category: category.value,
      })
      .open();
    return;
  }
  // 新增空白方案
  emit('select');
  modalApi.close();
}

/** 编辑结账模板 */
function handleEdit(template: FmsClosingTemplateRespVO) {
  const data = modalApi.getData() as TemplateSelectData;
  if (!data) {
    return;
  }
  templateFormModalApi
    .setData({
      accountSetId: data.accountSetId,
      subjects: data.subjects,
      template,
    })
    .open();
}

/** 删除结账模板 */
async function handleDelete(template: FmsClosingTemplateRespVO) {
  const data = modalApi.getData() as TemplateSelectData;
  if (!template.id || !data) {
    return;
  }
  try {
    await confirm(`确认删除结账模板“${template.name}”吗？`);
  } catch {
    return;
  }
  await deleteClosingTemplate(data.accountSetId, template.id);
  ElMessage.success($t('ui.actionMessage.deleteSuccess', [template.name]));
  await handleRefresh();
}
</script>

<template>
  <Modal title="选择结转模板" class="w-[760px]">
    <div class="mb-4 flex items-center gap-5">
      <ElTabs
        v-model="category"
        class="min-w-0 flex-1 [&_.el-tabs__content]:hidden [&_.el-tabs__header]:!m-0"
      >
        <ElTabPane
          v-for="item in categoryOptions"
          :key="item.value"
          :label="item.label"
          :name="item.value"
        />
      </ElTabs>
      <ElDropdown
        v-if="
          fmsStore.isAccountSetWritable &&
          hasAccessByCodes(['fms:closing:update'])
        "
        trigger="click"
        @command="handleCreate"
      >
        <ElButton plain type="primary">
          <IconifyIcon class="mr-1" icon="lucide:plus" />新增
          <IconifyIcon class="ml-1" icon="lucide:chevron-down" />
        </ElButton>
        <template #dropdown>
          <ElDropdownMenu>
            <ElDropdownItem command="template">新增模板</ElDropdownItem>
            <ElDropdownItem command="scheme">新增方案</ElDropdownItem>
          </ElDropdownMenu>
        </template>
      </ElDropdown>
    </div>

    <!-- 结账模板列表 -->
    <ElTable
      v-loading="loading"
      :data="filteredTemplates"
      border
      highlight-current-row
      stripe
      @row-dblclick="(row) => selectTemplate(row as FmsClosingTemplateRespVO)"
    >
      <ElTableColumn label="模板名称" min-width="260" prop="name" />
      <ElTableColumn align="center" label="分录数" width="90">
        <template #default="{ row }">{{ row.subjects.length }}</template>
      </ElTableColumn>
      <ElTableColumn align="center" label="操作" width="210">
        <template #default="{ row }">
          <ElButton
            link
            type="primary"
            @click="selectTemplate(row as FmsClosingTemplateRespVO)"
          >
            使用
          </ElButton>
          <template v-if="fmsStore.isAccountSetWritable">
            <ElButton
              v-if="hasAccessByCodes(['fms:closing:update'])"
              link
              type="primary"
              @click="handleEdit(row as FmsClosingTemplateRespVO)"
            >
              编辑
            </ElButton>
            <ElButton
              v-if="hasAccessByCodes(['fms:closing:update'])"
              link
              type="danger"
              @click="handleDelete(row as FmsClosingTemplateRespVO)"
            >
              删除
            </ElButton>
          </template>
        </template>
      </ElTableColumn>
    </ElTable>
    <div class="mt-3 text-xs text-muted-foreground">
      双击模板可直接进入结账方案表单
    </div>

    <!-- 添加或修改结账模板 -->
    <TemplateFormModal @success="handleRefresh" />
  </Modal>
</template>
