<!-- 绘图作品管理列表页 -->
<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { AiImageRespVO } from '#/api/ai1/creation/image';

import { onMounted } from 'vue';

import { confirm, DocAlert, Page } from '@vben/common-ui';
import { AiImageStatusEnum } from '@vben/constants';

import { ElMessage } from 'element-plus';

import { TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import { getImagePage, updateImage } from '#/api/ai1/creation/image';
import { $t } from '#/locales';

import {
  refreshGridRelatedData,
  useGridColumns,
  useGridFormSchema,
} from './data';

defineOptions({ name: 'AiImageManager' });

/** 公开 / 不公开 */
async function handlePublicStatus(row: AiImageRespVO) {
  const newStatus = !row.publicStatus;
  try {
    await confirm(`确认要将该图片设为【${newStatus ? '公开' : '不公开'}】吗？`);
  } catch {
    return;
  }
  await updateImage({ id: row.id, publicStatus: newStatus });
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
      autoLoad: false,
      ajax: {
        query: async ({ page }, formValues) => {
          return await getImagePage({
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
  } as VxeTableGridOptions<AiImageRespVO>,
});

/** 初始化 */
onMounted(async () => {
  const userList = await refreshGridRelatedData();
  gridApi.formApi.updateSchema([
    { fieldName: 'userId', componentProps: { options: userList } },
  ]);
  gridApi.query();
});
</script>

<template>
  <Page auto-content-height>
    <template #doc>
      <DocAlert title="AI 图片生成" url="https://doc.iocoder.cn/ai/image/" />
    </template>
    <Grid table-title="图片生成管理列表">
      <template #parentId="{ row }">
        <span v-if="row.parentId">#{{ row.parentId }}</span>
      </template>
      <template #actions="{ row }">
        <TableAction
          :actions="[
            {
              label: row.publicStatus ? '不公开' : '公开',
              type: 'primary',
              link: true,
              icon: row.publicStatus ? 'lucide:eye-off' : 'lucide:eye',
              auth: ['ai1:image:update'],
              disabled:
                !row.publicStatus && row.status !== AiImageStatusEnum.SUCCESS,
              onClick: handlePublicStatus.bind(null, row),
            },
          ]"
        />
      </template>
    </Grid>
  </Page>
</template>
