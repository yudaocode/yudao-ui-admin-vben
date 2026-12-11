<!-- 我的技能列表页：新增、ZIP 导入和维护，公开技能在「Skills 市场」浏览 -->
<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { AiSkillRespVO } from '#/api/ai1/skill';

import { ref } from 'vue';
import { useRouter } from 'vue-router';

import { DocAlert, Page, useVbenModal } from '@vben/common-ui';

import { ElLoading, ElMessage, ElTag, ElTooltip } from 'element-plus';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import { deleteSkillMy, getSkillMyPage, importSkillMy } from '#/api/ai1/skill';
import { $t } from '#/locales';

import { useGridColumns, useGridFormSchema } from '../data';
import Form from './modules/form.vue';

defineOptions({ name: 'AiSkillConfig' });

const router = useRouter();

const [FormModal, formModalApi] = useVbenModal({
  connectedComponent: Form,
  destroyOnClose: true,
});

/** 刷新列表 */
function handleRefresh() {
  gridApi.query();
}

/** 新增或编辑技能 */
function handleForm(row?: AiSkillRespVO) {
  formModalApi.setData(row ? { id: row.id } : null).open();
}

/** 删除技能 */
async function handleDelete(row: AiSkillRespVO) {
  const loadingInstance = ElLoading.service({
    text: $t('ui.actionMessage.deleting', [row.name]),
  });
  try {
    // 发起删除
    await deleteSkillMy(row.id!);
    ElMessage.success($t('ui.actionMessage.deleteSuccess', [row.name]));
    // 刷新列表
    handleRefresh();
  } finally {
    loadingInstance.close();
  }
}

/** 删除确认文案：被 Agent 引用时提示 */
function getDeleteConfirmTitle(row: AiSkillRespVO) {
  const agentTip = row.agentNames?.length
    ? `被 Agent【${row.agentNames.join('、')}】引用，`
    : '';
  return `${agentTip}删除技能将同时删除其全部文件，是否确认删除？`;
}

/** ZIP 导入：单个 ZIP 对应一个技能，根级必须有 SKILL.md；导入后默认私有 */
const importInputRef = ref<HTMLInputElement>();
const importing = ref(false);
function triggerImport() {
  importInputRef.value?.click();
}
async function handleImportChange(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = ''; // 允许重复选择同一个文件
  if (!file) {
    return;
  }
  if (!file.name.toLowerCase().endsWith('.zip')) {
    ElMessage.warning('请选择 .zip 文件');
    return;
  }
  importing.value = true;
  try {
    await importSkillMy(file);
    ElMessage.success('导入成功');
    handleRefresh();
  } finally {
    importing.value = false;
  }
}

/** 打开文件管理：能否修改以后端校验为准 */
function openFile(row: AiSkillRespVO) {
  router.push({
    name: 'AiSkillFile',
    params: { skillId: row.id },
    query: { from: 'config' },
  });
}

/** 打开 Skills 市场：独立隐藏路由，经浏览器后退或侧边菜单返回 */
function handleMarket() {
  router.push({ name: 'AiSkillMarket' });
}

const [Grid, gridApi] = useVbenVxeGrid({
  formOptions: {
    schema: useGridFormSchema(),
  },
  gridOptions: {
    columns: useGridColumns(),
    height: 'auto',
    keepSource: true,
    proxyConfig: {
      ajax: {
        query: async ({ page }, formValues) => {
          return await getSkillMyPage({
            pageNo: page.currentPage,
            pageSize: page.pageSize,
            ...formValues,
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
  } as VxeTableGridOptions<AiSkillRespVO>,
});
</script>

<template>
  <Page auto-content-height>
    <template #doc>
      <DocAlert title="Skills 技能" url="https://doc.iocoder.cn/ai/skill/" />
    </template>
    <FormModal @success="handleRefresh" />
    <input
      ref="importInputRef"
      type="file"
      accept=".zip,application/zip"
      class="hidden"
      @change="handleImportChange"
    />
    <Grid table-title="技能列表">
      <template #toolbar-tools>
        <TableAction
          :actions="[
            {
              label: $t('ui.actionTitle.create', ['技能']),
              type: 'primary',
              icon: ACTION_ICON.ADD,
              auth: ['ai1:skill:create'],
              onClick: () => handleForm(),
            },
            {
              label: 'Skills 市场',
              type: 'default',
              icon: 'lucide:store',
              onClick: handleMarket,
            },
            {
              label: 'ZIP 导入',
              type: 'primary',
              icon: ACTION_ICON.UPLOAD,
              auth: ['ai1:skill:create'],
              loading: importing,
              onClick: triggerImport,
            },
          ]"
        />
      </template>
      <template #agentNames="{ row }">
        <template v-if="row.agentNames?.length">
          <ElTag
            v-for="name in row.agentNames.slice(0, 2)"
            :key="name"
            class="mr-1"
          >
            {{ name }}
          </ElTag>
          <ElTooltip
            v-if="row.agentNames.length > 2"
            :content="row.agentNames.join('、')"
          >
            <ElTag>+{{ row.agentNames.length - 2 }}</ElTag>
          </ElTooltip>
        </template>
        <span v-else>-</span>
      </template>
      <template #actions="{ row }">
        <TableAction
          :actions="[
            {
              label: '文件管理',
              type: 'primary',
              link: true,
              icon: 'lucide:folder-open',
              onClick: openFile.bind(null, row),
            },
            {
              label: $t('common.edit'),
              type: 'primary',
              link: true,
              icon: ACTION_ICON.EDIT,
              auth: ['ai1:skill:update'],
              onClick: handleForm.bind(null, row),
            },
            {
              label: $t('common.delete'),
              type: 'danger',
              link: true,
              icon: ACTION_ICON.DELETE,
              auth: ['ai1:skill:delete'],
              popConfirm: {
                title: getDeleteConfirmTitle(row),
                confirm: handleDelete.bind(null, row),
              },
            },
          ]"
        />
      </template>
    </Grid>
  </Page>
</template>
