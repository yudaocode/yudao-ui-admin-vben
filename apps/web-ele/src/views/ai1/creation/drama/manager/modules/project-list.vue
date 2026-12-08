<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { AiDramaProjectRespVO } from '#/api/ai1/creation/drama/project';

import { confirm } from '@vben/common-ui';
import { AiDramaStatusEnum, DICT_TYPE } from '@vben/constants';
import { IconifyIcon } from '@vben/icons';

import { ElMessage } from 'element-plus';

import { TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  getDramaProjectPage,
  updateDramaProjectPublicStatus,
} from '#/api/ai1/creation/drama/project';
import { DictTag } from '#/components/dict-tag';
import { $t } from '#/locales';
import { formatDramaDuration } from '#/views/ai1/utils/format';

import {
  useProjectGridColumns,
  useProjectGridFormSchema,
} from '../project-data';

/** AI 短剧制作管理：项目列表 */
defineOptions({ name: 'AiDramaProjectList' });

/** 公开 / 不公开 */
async function handlePublicStatus(row: AiDramaProjectRespVO) {
  const newStatus = !row.publicStatus;
  try {
    await confirm(`确认要将该项目设为【${newStatus ? '公开' : '不公开'}】吗？`);
  } catch {
    return;
  }
  await updateDramaProjectPublicStatus({
    id: row.id,
    publicStatus: newStatus,
  });
  ElMessage.success($t('ui.actionMessage.operationSuccess'));
  await gridApi.query();
}

const [Grid, gridApi] = useVbenVxeGrid({
  formOptions: {
    schema: useProjectGridFormSchema(),
  },
  gridOptions: {
    columns: useProjectGridColumns(),
    height: 'auto',
    keepSource: true,
    proxyConfig: {
      ajax: {
        query: async ({ page }, formValues) => {
          return await getDramaProjectPage({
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
  } as VxeTableGridOptions<AiDramaProjectRespVO>,
});
</script>

<template>
  <div class="h-full">
    <Grid table-title="项目管理列表">
      <template #compose="{ row }">
        <a
          v-if="
            row.composeStatus === AiDramaStatusEnum.SUCCESS &&
            row.composeFileUrl
          "
          :href="row.composeFileUrl"
          target="_blank"
          class="inline-flex items-center text-[var(--el-color-primary)]"
        >
          <IconifyIcon icon="lucide:circle-play" class="mr-1" />
          {{ formatDramaDuration(row.composeDuration) }}
        </a>
        <DictTag
          v-else-if="row.composeStatus"
          :type="DICT_TYPE.AI_DRAMA_STATUS"
          :value="row.composeStatus"
        />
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
              auth: ['ai1:drama:update'],
              disabled:
                !row.publicStatus &&
                row.composeStatus !== AiDramaStatusEnum.SUCCESS,
              onClick: handlePublicStatus.bind(null, row),
            },
          ]"
        />
      </template>
    </Grid>
  </div>
</template>
