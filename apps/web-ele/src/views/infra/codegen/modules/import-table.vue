<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type {
  CodegenCreateListReqVO,
  DatabaseTableRespVO,
} from '#/api/infra/codegen';

import { reactive } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { ElLoading, ElMessage } from 'element-plus';

import { useVbenVxeGrid } from '#/adapter/vxe-table';
import { createCodegenList, getDatabaseTableList } from '#/api/infra/codegen';
import { $t } from '#/locales';
import {
  useImportTableColumns,
  useImportTableFormSchema,
} from '#/views/infra/codegen/data';

/** 定义组件事件 */
const emit = defineEmits<{
  (e: 'success'): void;
}>();

const formData = reactive<CodegenCreateListReqVO>({
  dataSourceConfigId: 0,
  tableNames: [], // 已选择的表列表
});

/** 处理选择变化 */
function handleCheckboxChange({
  records,
}: {
  records: DatabaseTableRespVO[];
}) {
  formData.tableNames = records.map((item) => item.name);
}

/** 表格实例 */
const [Grid, gridApi] = useVbenVxeGrid({
  formOptions: {
    schema: useImportTableFormSchema(),
    submitOnChange: true,
  },
  gridOptions: {
    columns: useImportTableColumns(),
    height: 600,
    keepSource: true,
    proxyConfig: {
      ajax: {
        query: async ({ page }, formValues) => {
          if (
            formValues.dataSourceConfigId === undefined ||
            formValues.dataSourceConfigId === null
          ) {
            return [];
          }
          formData.dataSourceConfigId = formValues.dataSourceConfigId;
          return await getDatabaseTableList({
            pageNo: page.currentPage,
            pageSize: page.pageSize,
            ...formValues,
          });
        },
      },
    },
    rowConfig: {
      keyField: 'name',
      isHover: true,
    },
    toolbarConfig: {
      enabled: false,
    },
    checkboxConfig: {
      highlight: true,
      range: true,
    },
    pagerConfig: {
      enabled: false,
    },
  } as VxeTableGridOptions<DatabaseTableRespVO>,
  gridEvents: {
    checkboxChange: handleCheckboxChange,
    checkboxAll: handleCheckboxChange,
  },
});

/** 模态框实例 */
const [Modal, modalApi] = useVbenModal({
  title: '导入表',
  class: 'w-1/2',
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      // 关闭时清空选择状态
      formData.tableNames = [];
      await gridApi.grid?.clearCheckboxRow();
    }
  },
  async onConfirm() {
    const { dataSourceConfigId } = await gridApi.formApi.getValues();
    // 1.1 获取表单值
    if (dataSourceConfigId === undefined || dataSourceConfigId === null) {
      ElMessage.error('请选择数据源');
      return;
    }
    // 1.2 校验是否选择了表
    if (formData.tableNames.length === 0) {
      ElMessage.error('请选择需要导入的表');
      return;
    }

    formData.dataSourceConfigId = dataSourceConfigId;
    modalApi.lock();
    // 2. 提交请求
    const loadingInstance = ElLoading.service({
      text: '导入中...',
    });
    try {
      await createCodegenList(formData);
      // 关闭并提示
      await modalApi.close();
      emit('success');
      ElMessage.success($t('ui.actionMessage.operationSuccess'));
    } finally {
      loadingInstance.close();
      modalApi.unlock();
    }
  },
});
</script>

<template>
  <Modal>
    <Grid />
  </Modal>
</template>
