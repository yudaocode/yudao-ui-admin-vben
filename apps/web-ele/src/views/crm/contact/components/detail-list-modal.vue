<!-- 联系人列表的选择：用于【商机】详情、跟进记录中，选择要关联的联系人 -->
<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { CrmContactRespVO } from '#/api/crm/contact';

import { nextTick, ref } from 'vue';
import { useRouter } from 'vue-router';

import { useVbenModal } from '@vben/common-ui';

import { ElButton, ElMessage } from 'element-plus';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import { getContactPageByCustomer } from '#/api/crm/contact';
import { $t } from '#/locales';

import { useDetailListColumns } from './data';
import Form from './form.vue';

const props = defineProps<{
  customerId?: number; // 关联联系人与商机时，需要传入 customerId 进行筛选
}>();

const emit = defineEmits<{
  success: [contactIds: number[], rows: CrmContactRespVO[]];
}>();

const { push } = useRouter();

const [FormModal, formModalApi] = useVbenModal({
  connectedComponent: Form,
  destroyOnClose: true,
});

const checkedRows = ref<CrmContactRespVO[]>([]); // 跨页、跨搜索勾选的联系人

/** 更新勾选的联系人 */
function updateCheckedRows(rows: CrmContactRespVO[], checked: boolean) {
  const ids = new Set(rows.map((row) => row.id));
  checkedRows.value = checkedRows.value.filter((item) => !ids.has(item.id));
  if (checked) {
    checkedRows.value.push(...rows);
  }
}

/** 勾选或取消单个联系人 */
function handleCheckboxChange({
  checked,
  row,
}: {
  checked: boolean;
  row: CrmContactRespVO;
}) {
  updateCheckedRows([row], checked);
}

/** 全选或取消全选当前页联系人 */
function handleCheckboxAll({ checked }: { checked: boolean }) {
  updateCheckedRows(gridApi.grid.getData() as CrmContactRespVO[], checked);
}

/** 加载列表后，回显当前页已勾选的联系人 */
async function handleQuerySuccess() {
  await nextTick();
  const ids = new Set(checkedRows.value.map((item) => item.id));
  const rows = (gridApi.grid.getData() as CrmContactRespVO[]).filter((row) =>
    ids.has(row.id),
  );
  await gridApi.grid.setCheckboxRow(rows, true);
}

/** 刷新列表 */
function handleRefresh() {
  return gridApi.query();
}

/** 新增联系人 */
function handleForm() {
  formModalApi.setData({ customerId: props.customerId }).open();
}

/** 查看联系人详情 */
function handleDetail(row: CrmContactRespVO) {
  push({ name: 'CrmContactDetail', params: { id: row.id } });
}

/** 查看客户详情 */
function handleCustomerDetail(row: CrmContactRespVO) {
  push({ name: 'CrmCustomerDetail', params: { id: row.customerId } });
}

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    if (checkedRows.value.length === 0) {
      ElMessage.error('请先选择联系人后操作！');
      return;
    }
    modalApi.lock();
    try {
      const contactIds = checkedRows.value.map((item) => item.id);
      await modalApi.close();
      // 回传选中的联系人
      emit('success', contactIds, checkedRows.value);
    } finally {
      modalApi.unlock();
    }
  },
});

const [Grid, gridApi] = useVbenVxeGrid({
  formOptions: {
    schema: [
      {
        fieldName: 'name',
        label: '联系人名称',
        component: 'Input',
      },
    ],
  },
  gridOptions: {
    columns: useDetailListColumns(),
    height: 600,
    keepSource: true,
    proxyConfig: {
      ajax: {
        query: async ({ page }, formValues) =>
          getContactPageByCustomer({
            pageNo: page.currentPage,
            pageSize: page.pageSize,
            customerId: props.customerId,
            ...formValues,
          }),
        querySuccess: handleQuerySuccess,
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
  } as VxeTableGridOptions<CrmContactRespVO>,
  gridEvents: {
    checkboxAll: handleCheckboxAll,
    checkboxChange: handleCheckboxChange,
  },
});
</script>

<template>
  <Modal title="关联联系人" class="w-2/5">
    <FormModal @success="handleRefresh" />
    <Grid>
      <template #toolbar-tools>
        <TableAction
          :actions="[
            {
              label: $t('ui.actionTitle.create', ['联系人']),
              type: 'primary',
              icon: ACTION_ICON.ADD,
              auth: ['crm:contact:create'],
              onClick: handleForm,
            },
          ]"
        />
      </template>
      <template #name="{ row }">
        <ElButton type="primary" link @click="handleDetail(row)">
          {{ row.name }}
        </ElButton>
      </template>
      <template #customerName="{ row }">
        <ElButton type="primary" link @click="handleCustomerDetail(row)">
          {{ row.customerName }}
        </ElButton>
      </template>
    </Grid>
  </Modal>
</template>
