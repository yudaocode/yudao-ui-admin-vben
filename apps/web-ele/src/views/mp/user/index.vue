<!-- 公众号粉丝列表页 -->
<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { MpTagSimpleRespVO } from '#/api/mp/tag';
import type { MpUserRespVO } from '#/api/mp/user';

import { onMounted, ref } from 'vue';

import { confirm, DocAlert, Page, useVbenModal } from '@vben/common-ui';

import { ElLoading, ElMessage, ElTag } from 'element-plus';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import { getSimpleTagList } from '#/api/mp/tag';
import { getUserPage, syncUser } from '#/api/mp/user';
import { $t } from '#/locales';
import { WxAccountSelect } from '#/views/mp/components';

import { useGridColumns, useGridFormSchema } from './data';
import Form from './modules/form.vue';

defineOptions({ name: 'MpUser' });

const [FormModal, formModalApi] = useVbenModal({
  connectedComponent: Form,
  destroyOnClose: true,
});
const tagList = ref<MpTagSimpleRespVO[]>([]);
const selectedAccountId = ref<number>();

/** 刷新列表 */
function handleRefresh() {
  gridApi.query();
}

/** 公众号变化时查询数据 */
async function handleAccountChange(accountId: number) {
  selectedAccountId.value = accountId;
  await gridApi.formApi.setValues({ accountId });
  await gridApi.formApi.submitForm();
}

/** 编辑公众号粉丝 */
function handleEdit(row: MpUserRespVO) {
  formModalApi.setData({ id: row.id }).open();
}

/** 同步公众号粉丝 */
async function handleSync() {
  const formValues = await gridApi.formApi.getValues();
  const accountId = formValues.accountId;
  if (!accountId) {
    ElMessage.warning('请先选择公众号');
    return;
  }

  await confirm('是否确认同步粉丝？');
  const loadingInstance = ElLoading.service({
    text: '正在同步粉丝...',
  });
  try {
    await syncUser(accountId);
    ElMessage.success(
      '开始从微信公众号同步粉丝信息，同步需要一段时间，建议稍后再查询',
    );
    handleRefresh();
  } finally {
    loadingInstance.close();
  }
}

const [Grid, gridApi] = useVbenVxeGrid({
  formOptions: {
    handleReset: async () => {
      await gridApi.formApi.reset();
      await gridApi.formApi.setFieldValue('accountId', selectedAccountId.value);
      await gridApi.formApi.submit();
    },
    schema: useGridFormSchema(),
  },
  gridOptions: {
    columns: useGridColumns(),
    height: 'auto',
    keepSource: true,
    proxyConfig: {
      ajax: {
        query: async ({ page }, formValues) => {
          return await getUserPage({
            pageNo: page.currentPage,
            pageSize: page.pageSize,
            ...formValues,
            accountId: formValues.accountId,
          });
        },
      },
      autoLoad: false,
    },
    rowConfig: {
      keyField: 'id',
      isHover: true,
    },
    toolbarConfig: {
      refresh: true,
      search: true,
    },
  } as VxeTableGridOptions<MpUserRespVO>,
});

/** 初始化 */
onMounted(async () => {
  tagList.value = await getSimpleTagList();
});
</script>

<template>
  <Page auto-content-height>
    <template #doc>
      <DocAlert title="公众号粉丝" url="https://doc.iocoder.cn/mp/user/" />
    </template>

    <FormModal @success="handleRefresh" />

    <Grid table-title="粉丝列表">
      <template #form-accountId>
        <WxAccountSelect @change="handleAccountChange" />
      </template>
      <template #toolbar-tools>
        <TableAction
          :actions="[
            {
              label: '同步',
              type: 'primary',
              icon: ACTION_ICON.REFRESH,
              auth: ['mp:user:sync'],
              onClick: handleSync,
            },
          ]"
        />
      </template>
      <template #tagIds="{ row }">
        <ElTag v-for="tagId in row.tagIds || []" :key="tagId" class="mr-1">
          {{ tagList.find((tag) => tag.tagId === tagId)?.name || tagId }}
        </ElTag>
      </template>
      <template #actions="{ row }">
        <TableAction
          :actions="[
            {
              label: $t('common.edit'),
              type: 'primary',
              link: true,
              icon: ACTION_ICON.EDIT,
              auth: ['mp:user:update'],
              onClick: handleEdit.bind(null, row),
            },
          ]"
        />
      </template>
    </Grid>
  </Page>
</template>
