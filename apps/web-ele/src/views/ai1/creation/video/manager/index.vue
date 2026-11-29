<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { AiVideoApi } from '#/api/ai1/creation/video';

import { confirm, DocAlert, Page } from '@vben/common-ui';
import { AiVideoStatusEnum } from '@vben/constants';
import { IconifyIcon } from '@vben/icons';

import { ElLink, ElMessage } from 'element-plus';

import { TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import { getVideoPage, updateVideo } from '#/api/ai1/creation/video';
import { $t } from '#/locales';

import { useGridColumns, useGridFormSchema } from './data';

/** AI 视频：视频生成管理 */
defineOptions({ name: 'AiVideoManager' });

/** 公开 / 不公开 */
async function handlePublicStatus(row: AiVideoApi.Video) {
  const newStatus = !row.publicStatus;
  try {
    await confirm(`确认要将该视频设为【${newStatus ? '公开' : '不公开'}】吗？`);
  } catch {
    return;
  }
  await updateVideo({ id: row.id, publicStatus: newStatus });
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
          return await getVideoPage({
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
  } as VxeTableGridOptions<AiVideoApi.Video>,
});
</script>

<template>
  <Page auto-content-height>
    <template #doc>
      <DocAlert title="AI 视频生成" url="https://doc.iocoder.cn/ai/video/" />
    </template>
    <Grid table-title="视频生成管理列表">
      <template #videoUrl="{ row }">
        <ElLink
          v-if="row.status === AiVideoStatusEnum.SUCCESS && row.videoUrl"
          type="primary"
          :href="row.videoUrl"
          target="_blank"
        >
          <IconifyIcon icon="ep:video-play" class="mr-1" />
          播放
        </ElLink>
        <span v-else>-</span>
      </template>
      <template #errorMessage="{ row }">
        <span
          v-if="row.status === AiVideoStatusEnum.FAIL"
          class="text-[var(--el-color-danger)]"
        >
          {{ row.errorMessage || '-' }}
        </span>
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
              auth: ['ai1:video:update'],
              disabled:
                !row.publicStatus && row.status !== AiVideoStatusEnum.SUCCESS,
              onClick: handlePublicStatus.bind(null, row),
            },
          ]"
        />
      </template>
    </Grid>
  </Page>
</template>
