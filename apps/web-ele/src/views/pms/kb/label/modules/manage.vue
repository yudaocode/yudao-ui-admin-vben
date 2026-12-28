<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { PmsKnowledgeDocumentLabelRespVO } from '#/api/pms/kb/content/document/label';

import { nextTick } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { ElButton, ElMessage, ElTag } from 'element-plus';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  deleteKnowledgeDocumentLabel,
  getKnowledgeDocumentLabelList,
} from '#/api/pms/kb/content/document/label';
import { $t } from '#/locales';

import { useLabelManageGridColumns } from '../data';
import KnowledgeLabelForm from './form.vue';

defineOptions({ name: 'PmsKnowledgeLabelManageDialog' });

const emit = defineEmits<{ success: [] }>();

const [KnowledgeLabelFormModal, knowledgeLabelFormModalApi] = useVbenModal({
  destroyOnClose: true,
  connectedComponent: KnowledgeLabelForm,
});

const [Grid, gridApi] = useVbenVxeGrid({
  gridOptions: {
    columns: useLabelManageGridColumns(),
    height: 360,
    pagerConfig: { enabled: false },
    proxyConfig: {
      ajax: {
        query: async () => {
          const list = await getKnowledgeDocumentLabelList();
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
    toolbarConfig: {
      enabled: false,
    },
  } as VxeTableGridOptions<PmsKnowledgeDocumentLabelRespVO>,
});

/** 新增或编辑文档标签 */
function handleForm(label?: PmsKnowledgeDocumentLabelRespVO) {
  knowledgeLabelFormModalApi
    .setData(label ? { id: label.id } : undefined)
    .open();
}

/** 删除文档标签 */
async function handleDelete(label: PmsKnowledgeDocumentLabelRespVO) {
  // 发起删除
  await deleteKnowledgeDocumentLabel(label.id);
  ElMessage.success($t('ui.actionMessage.deleteSuccess', [label.name]));
  await gridApi.query();
  emit('success');
}

/** 标签表单提交成功 */
async function handleFormSuccess() {
  await gridApi.query();
  emit('success');
}

const [Modal] = useVbenModal({
  class: 'w-[720px]',
  footer: false,
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      return;
    }
    await nextTick();
    gridApi.query();
  },
});
</script>

<template>
  <Modal title="管理文档标签">
    <div class="mb-4 flex items-center justify-between">
      <span class="text-[13px] text-[var(--el-text-color-secondary)]">
        文档标签可用于归类和快速筛选知识文档
      </span>
      <ElButton
        v-access:code="['pms:kb:library:update']"
        type="primary"
        @click="handleForm()"
      >
        新增标签
      </ElButton>
    </div>
    <!-- 标签列表 -->
    <Grid>
      <template #name="{ row }">
        <ElTag :color="row.color" effect="dark">{{ row.name }}</ElTag>
      </template>
      <template #actions="{ row }">
        <TableAction
          :actions="[
            {
              label: '编辑',
              type: 'primary',
              link: true,
              icon: ACTION_ICON.EDIT,
              auth: ['pms:kb:library:update'],
              onClick: () => handleForm(row),
            },
            {
              label: '删除',
              type: 'danger',
              link: true,
              icon: ACTION_ICON.DELETE,
              auth: ['pms:kb:library:delete'],
              popConfirm: {
                title: `确认删除标签“${row.name}”吗？`,
                confirm: handleDelete.bind(null, row),
              },
            },
          ]"
        />
      </template>
    </Grid>

    <!-- 表单弹窗 -->
    <KnowledgeLabelFormModal @success="handleFormSuccess" />
  </Modal>
</template>
