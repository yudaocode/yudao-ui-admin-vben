<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { AiSkillApi } from '#/api/ai1/skill';

import { useRouter } from 'vue-router';

import { confirm, DocAlert, Page } from '@vben/common-ui';

import { ElMessage, ElTag, ElTooltip } from 'element-plus';

import { TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import { getSkillPage, updateSkillPublicStatus } from '#/api/ai1/skill';
import { $t } from '#/locales';

import { useGridColumns, useGridFormSchema } from '../data';

/** Skills 管理（控制台）：只保留查询与公开/不公开；新建、导入、编辑、删除由用户在【Skills 配置】完成 */
defineOptions({ name: 'AiSkill' });

const router = useRouter();

/** 预览：只读查看技能文件，审核权限可查看他人私有技能 */
function handlePreview(row: AiSkillApi.Skill) {
  router.push({
    name: 'AiSkillFile',
    params: { skillId: row.id },
    query: { from: 'manager', readonly: 'true' },
  });
}

/** 公开 / 不公开 */
async function handlePublicStatus(row: AiSkillApi.Skill) {
  const publicStatus = !row.publicStatus;
  try {
    await confirm(
      `确认要将技能【${row.name}】设为【${publicStatus ? '公开' : '不公开'}】吗？`,
    );
  } catch {
    return;
  }
  await updateSkillPublicStatus(row.id!, publicStatus);
  ElMessage.success($t('ui.actionMessage.operationSuccess'));
  await gridApi.query();
}

const [Grid, gridApi] = useVbenVxeGrid({
  formOptions: {
    schema: useGridFormSchema(true),
  },
  gridOptions: {
    columns: useGridColumns(true),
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
      <DocAlert title="Skills 技能" url="https://doc.iocoder.cn/ai/skill/" />
    </template>
    <Grid table-title="技能列表">
      <template #publicStatus="{ row }">
        <ElTag :type="row.publicStatus ? 'success' : 'info'">
          {{ row.publicStatus ? '已公开' : '未公开' }}
        </ElTag>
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
              label: '预览',
              type: 'primary',
              link: true,
              icon: 'lucide:eye',
              auth: ['ai1:skill:publish'],
              onClick: handlePreview.bind(null, row),
            },
            {
              label: row.publicStatus ? '不公开' : '公开',
              type: 'primary',
              link: true,
              icon: row.publicStatus ? 'lucide:lock' : 'lucide:globe',
              auth: ['ai1:skill:publish'],
              onClick: handlePublicStatus.bind(null, row),
            },
          ]"
        />
      </template>
    </Grid>
  </Page>
</template>
