<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { AiSkillApi } from '#/api/ai/skill';

import { confirm, DocAlert, Page } from '@vben/common-ui';

import { ElMessage, ElTag } from 'element-plus';

import { TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import { getSkillPage, updateSkillPublicStatus } from '#/api/ai/skill';
import { $t } from '#/locales';

import { useGridColumns, useGridFormSchema } from './data';

/** AI 技能管理：仅负责查询、公开/不公开；新建、修改、删除在【我的技能】 */
defineOptions({ name: 'AiSkill' });

/** 公开 / 不公开 */
async function handlePublicStatus(row: AiSkillApi.Skill) {
  const newStatus = !row.publicStatus;
  try {
    await confirm(
      `确认要将技能【${row.name}】设为【${newStatus ? '公开' : '不公开'}】吗？`,
    );
  } catch {
    return;
  }
  await updateSkillPublicStatus(row.id!, newStatus);
  ElMessage.success($t('ui.actionMessage.operationSuccess'));
  await gridApi.query();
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
          return await getSkillPage({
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
  } as VxeTableGridOptions<AiSkillApi.Skill>,
});
</script>

<template>
  <Page auto-content-height>
    <template #doc>
      <DocAlert title="AI 手册" url="https://doc.iocoder.cn/ai/build/" />
    </template>
    <Grid table-title="技能列表">
      <template #agentNames="{ row }">
        <template v-if="row.agentNames?.length">
          <ElTag v-for="agentName in row.agentNames" :key="agentName" class="mr-1">
            {{ agentName }}
          </ElTag>
        </template>
        <span v-else>-</span>
      </template>
      <template #actions="{ row }">
        <TableAction
          :actions="[
            {
              label: row.publicStatus ? '不公开' : '公开',
              type: 'primary',
              link: true,
              icon: row.publicStatus ? 'lucide:eye-off' : 'lucide:eye',
              auth: ['ai:skill:update'],
              onClick: handlePublicStatus.bind(null, row),
            },
          ]"
        />
      </template>
    </Grid>
  </Page>
</template>
