<script lang="ts" setup>
import type { TableColumnsType } from 'antdv-next';

import type { FmsClosingTemplateRespVO } from '#/api/fms/closing/template';
import type { FmsSubjectRespVO } from '#/api/fms/config/subject';

import { computed, ref } from 'vue';

import { useAccess } from '@vben/access';
import { confirm, useVbenModal } from '@vben/common-ui';
import { DICT_TYPE, FMS_CLOSING_TEMPLATE_CATEGORY } from '@vben/constants';
import { getIntDictOptions } from '@vben/hooks';
import { IconifyIcon } from '@vben/icons';

import { Button, Dropdown, Menu, message, Table, Tabs } from 'antdv-next';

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

const categoryTabs = categoryOptions.map((item) => ({
  // antdv-next 页签 key 仅支持字符串
  key: String(item.value),
  label: item.label,
}));

const activeCategoryKey = computed({
  get: () => String(category.value),
  set: (value) => {
    category.value = Number(value);
  },
}); // 当前模板分类的字符串形式

const filteredTemplates = computed(() =>
  templates.value.filter((item) => item.category === category.value),
); // 当前分类的模板列表

const templateColumns: TableColumnsType = [
  { title: '模板名称', dataIndex: 'name', minWidth: 260 },
  { title: '分录数', dataIndex: 'entries', align: 'center', width: 90 },
  { title: '操作', key: 'action', align: 'center', width: 210 },
]; // 结账模板列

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
  message.success($t('ui.actionMessage.deleteSuccess', [template.name]));
  await handleRefresh();
}
</script>

<template>
  <Modal title="选择结转模板" class="w-[760px]">
    <div class="mb-4 flex items-center gap-5">
      <Tabs
        v-model:active-key="activeCategoryKey"
        :items="categoryTabs"
        class="closing-template-tabs min-w-0 flex-1"
      />
      <Dropdown
        v-if="
          fmsStore.isAccountSetWritable &&
          hasAccessByCodes(['fms:closing:update'])
        "
      >
        <Button ghost type="primary">
          <IconifyIcon class="mr-1" icon="lucide:plus" />新增
          <IconifyIcon class="ml-1" icon="lucide:chevron-down" />
        </Button>
        <template #popupRender>
          <Menu>
            <Menu.Item key="template" @click="handleCreate('template')">
              新增模板
            </Menu.Item>
            <Menu.Item key="scheme" @click="handleCreate('scheme')">
              新增方案
            </Menu.Item>
          </Menu>
        </template>
      </Dropdown>
    </div>

    <!-- 结账模板列表 -->
    <Table
      bordered
      :columns="templateColumns"
      :custom-row="
        (record: Record<string, any>) => ({
          onDblclick: () => selectTemplate(record as FmsClosingTemplateRespVO),
        })
      "
      :data-source="filteredTemplates"
      :loading="loading"
      :pagination="false"
      row-key="id"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.dataIndex === 'entries'">
          {{ record.subjects.length }}
        </template>
        <template v-else-if="column.key === 'action'">
          <Button
            type="link"
            @click="selectTemplate(record as FmsClosingTemplateRespVO)"
          >
            使用
          </Button>
          <template v-if="fmsStore.isAccountSetWritable">
            <Button
              v-if="hasAccessByCodes(['fms:closing:update'])"
              type="link"
              @click="handleEdit(record as FmsClosingTemplateRespVO)"
            >
              编辑
            </Button>
            <Button
              v-if="hasAccessByCodes(['fms:closing:update'])"
              danger
              type="link"
              @click="handleDelete(record as FmsClosingTemplateRespVO)"
            >
              删除
            </Button>
          </template>
        </template>
      </template>
    </Table>
    <div class="mt-3 text-xs text-muted-foreground">
      双击模板可直接进入结账方案表单
    </div>

    <!-- 添加或修改结账模板 -->
    <TemplateFormModal @success="handleRefresh" />
  </Modal>
</template>

<style scoped>
.closing-template-tabs :deep(.ant-tabs-nav) {
  margin-bottom: 0;
}
</style>
