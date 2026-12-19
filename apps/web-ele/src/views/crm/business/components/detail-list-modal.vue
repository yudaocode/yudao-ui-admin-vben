<!-- 商机选择对话框：用于联系人详情、跟进记录中关联已有商机 -->
<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { CrmBusinessRespVO } from '#/api/crm/business';

import { nextTick, ref } from 'vue';
import { useRouter } from 'vue-router';

import { useVbenModal } from '@vben/common-ui';

import { ElButton, ElMessage } from 'element-plus';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import { getBusinessPageByCustomer } from '#/api/crm/business';
import { $t } from '#/locales';

import { useBusinessDetailListColumns } from './data';
import Form from './form.vue';

const props = defineProps<{
  customerId?: number; // 关联联系人与商机时，需要传入 customerId 进行筛选
}>();

const emit = defineEmits<{
  success: [businessIds: number[], rows: CrmBusinessRespVO[]];
}>();

const { push } = useRouter();

const [FormModal, formModalApi] = useVbenModal({
  connectedComponent: Form,
  destroyOnClose: true,
});

const checkedRows = ref<CrmBusinessRespVO[]>([]); // 跨页、跨搜索勾选的商机

/** 刷新列表 */
function handleRefresh() {
  return gridApi.query();
}

/** 新增商机 */
function handleForm() {
  formModalApi.setData({ customerId: props.customerId }).open();
}

/** 查看商机详情 */
function handleDetail(row: CrmBusinessRespVO) {
  push({ name: 'CrmBusinessDetail', params: { id: row.id } });
}

/** 查看客户详情 */
function handleCustomerDetail(row: CrmBusinessRespVO) {
  push({ name: 'CrmCustomerDetail', params: { id: row.customerId } });
}

/** 更新勾选的商机 */
function updateCheckedRows(rows: CrmBusinessRespVO[], checked: boolean) {
  const ids = new Set(rows.map((row) => row.id));
  checkedRows.value = checkedRows.value.filter((item) => !ids.has(item.id));
  if (checked) {
    checkedRows.value.push(...rows);
  }
}

/** 勾选或取消单个商机 */
function handleCheckboxChange({
  checked,
  row,
}: {
  checked: boolean;
  row: CrmBusinessRespVO;
}) {
  updateCheckedRows([row], checked);
}

/** 全选或取消全选当前页商机 */
function handleCheckboxAll({ checked }: { checked: boolean }) {
  updateCheckedRows(gridApi.grid.getData() as CrmBusinessRespVO[], checked);
}

/** 加载列表后，回显当前页已勾选的商机 */
async function handleQuerySuccess() {
  await nextTick();
  const ids = new Set(checkedRows.value.map((item) => item.id));
  const rows = (gridApi.grid.getData() as CrmBusinessRespVO[]).filter((row) =>
    ids.has(row.id),
  );
  await gridApi.grid.setCheckboxRow(rows, true);
}

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    if (checkedRows.value.length === 0) {
      ElMessage.error('请先选择商机后操作！');
      return;
    }
    modalApi.lock();
    try {
      const businessIds = checkedRows.value.map((item) => item.id);
      await modalApi.close();
      // 返回选中的商机
      emit('success', businessIds, checkedRows.value);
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
        label: '商机名称',
        component: 'Input',
      },
    ],
  },
  gridOptions: {
    columns: useBusinessDetailListColumns(),
    height: 600,
    keepSource: true,
    proxyConfig: {
      ajax: {
        query: async ({ page }, formValues) =>
          getBusinessPageByCustomer({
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
    },
    toolbarConfig: {
      refresh: true,
      search: true,
    },
  } as VxeTableGridOptions<CrmBusinessRespVO>,
  gridEvents: {
    checkboxAll: handleCheckboxAll,
    checkboxChange: handleCheckboxChange,
  },
});
</script>

<template>
  <Modal title="关联商机" class="w-2/5">
    <FormModal @success="handleRefresh" />
    <Grid>
      <template #toolbar-tools>
        <TableAction
          :actions="[
            {
              label: $t('ui.actionTitle.create', ['商机']),
              type: 'primary',
              icon: ACTION_ICON.ADD,
              auth: ['crm:business:create'],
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
