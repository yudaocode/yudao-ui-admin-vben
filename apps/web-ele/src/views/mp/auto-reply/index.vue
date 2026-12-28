<!-- 公众号自动回复列表页 -->
<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { MpAutoReplyRespVO } from '#/api/mp/auto-reply';

import { computed, nextTick, ref } from 'vue';

import { DocAlert, Page, useVbenModal } from '@vben/common-ui';
import { AutoReplyMsgType } from '@vben/constants';
import { IconifyIcon } from '@vben/icons';

import { ElLoading, ElMessage, ElRow, ElTabPane, ElTabs } from 'element-plus';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  deleteAutoReply,
  getAutoReply,
  getAutoReplyPage,
} from '#/api/mp/auto-reply';
import { $t } from '#/locales';
import { MpAccountSelect } from '#/views/mp/components';

import { useGridColumns, useGridFormSchema } from './data';
import ReplyContent from './modules/content.vue';
import Form from './modules/form.vue';

defineOptions({ name: 'MpAutoReply' });

const [FormModal, formModalApi] = useVbenModal({
  connectedComponent: Form,
  destroyOnClose: true,
});
const msgType = ref<string>(String(AutoReplyMsgType.Keyword)); // 消息类型
const replyCount = ref(0);
const showCreateButton = computed(
  () =>
    Number(msgType.value) !== AutoReplyMsgType.Follow || replyCount.value === 0,
); // 关注时回复只能创建一条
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

/** 切换回复类型 */
async function onTabChange(tabName: string) {
  msgType.value = tabName;
  await nextTick();
  // 更新 columns
  const columns = useGridColumns(Number(msgType.value) as AutoReplyMsgType);
  if (columns) {
    // 使用 setGridOptions 更新列配置
    gridApi.setGridOptions({ columns });
    // 等待列配置更新完成
    await nextTick();
  }
  // 查询数据
  await gridApi.reload();
}

/** 新增自动回复 */
async function handleCreate() {
  const formValues = await gridApi.formApi.getValues();
  formModalApi
    .setData({
      msgType: Number(msgType.value) as AutoReplyMsgType,
      accountId: formValues.accountId,
    })
    .open();
}

/** 编辑自动回复 */
async function handleEdit(row: MpAutoReplyRespVO) {
  const data = await getAutoReply(row.id);
  formModalApi
    .setData({
      msgType: Number(msgType.value) as AutoReplyMsgType,
      accountId: row.accountId,
      row: data,
    })
    .open();
}

/** 删除自动回复 */
async function handleDelete(row: MpAutoReplyRespVO) {
  const loadingInstance = ElLoading.service({
    text: $t('ui.actionMessage.deleting', ['自动回复']),
  });
  try {
    // 发起删除
    await deleteAutoReply(row.id);
    ElMessage.success($t('ui.actionMessage.deleteSuccess'));
    // 刷新列表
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
    columns: useGridColumns(Number(msgType.value) as AutoReplyMsgType),
    height: 'auto',
    keepSource: true,
    proxyConfig: {
      ajax: {
        query: async ({ page }, formValues) => {
          const data = await getAutoReplyPage({
            pageNo: page.currentPage,
            pageSize: page.pageSize,
            type: Number(msgType.value) as AutoReplyMsgType,
            ...formValues,
            accountId: formValues.accountId,
          });
          replyCount.value = data.list.length;
          return data;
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
  } as VxeTableGridOptions<MpAutoReplyRespVO>,
});
</script>

<template>
  <Page auto-content-height>
    <template #doc>
      <DocAlert title="自动回复" url="https://doc.iocoder.cn/mp/auto-reply/" />
    </template>

    <FormModal @success="handleRefresh" />
    <Grid>
      <template #form-accountId>
        <MpAccountSelect auto-select @change="handleAccountChange" />
      </template>
      <template #toolbar-actions>
        <ElTabs
          v-model="msgType"
          class="w-full"
          @tab-change="(activeName) => onTabChange(activeName as string)"
        >
          <ElTabPane :name="String(AutoReplyMsgType.Follow)">
            <template #label>
              <ElRow align="middle">
                <IconifyIcon icon="lucide:star" class="mr-[2px]" /> 关注时回复
              </ElRow>
            </template>
          </ElTabPane>
          <ElTabPane :name="String(AutoReplyMsgType.Message)">
            <template #label>
              <ElRow align="middle">
                <IconifyIcon
                  icon="lucide:message-circle-more"
                  class="mr-[2px]"
                />
                消息回复
              </ElRow>
            </template>
          </ElTabPane>
          <ElTabPane :name="String(AutoReplyMsgType.Keyword)">
            <template #label>
              <ElRow align="middle">
                <IconifyIcon icon="lucide:newspaper" class="mr-[2px]" />
                关键词回复
              </ElRow>
            </template>
          </ElTabPane>
        </ElTabs>
      </template>
      <template #toolbar-tools>
        <TableAction
          v-if="showCreateButton"
          :actions="[
            {
              label: $t('ui.actionTitle.create', ['自动回复']),
              type: 'primary',
              icon: ACTION_ICON.ADD,
              auth: ['mp:auto-reply:create'],
              onClick: handleCreate,
            },
          ]"
        />
      </template>
      <template #replyContent="{ row }">
        <ReplyContent :row="row" />
      </template>
      <template #actions="{ row }">
        <TableAction
          :actions="[
            {
              label: $t('common.edit'),
              type: 'primary',
              link: true,
              icon: ACTION_ICON.EDIT,
              auth: ['mp:auto-reply:update'],
              onClick: handleEdit.bind(null, row),
            },
            {
              label: $t('common.delete'),
              type: 'danger',
              link: true,
              icon: ACTION_ICON.DELETE,
              auth: ['mp:auto-reply:delete'],
              popConfirm: {
                title: '是否确认删除此数据?',
                confirm: handleDelete.bind(null, row),
              },
            },
          ]"
        />
      </template>
    </Grid>
  </Page>
</template>
