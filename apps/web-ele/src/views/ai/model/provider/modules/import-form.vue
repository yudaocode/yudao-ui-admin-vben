<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';

import { useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { useVbenVxeGrid } from '#/adapter/vxe-table';
import { getModelSimpleList } from '#/api/ai/model/model';
import { getRemoteModelList, importModels } from '#/api/ai/model/provider';

import { useImportGridColumns, useImportGridFormSchema } from '../data';

interface RemoteModel {
  model: string; // 模型标识
  imported: boolean; // 是否已导入
}

const emit = defineEmits<{
  (e: 'success'): void;
}>();

let checkedModels: string[] = []; // 已勾选的模型标识
let remoteList: RemoteModel[] | undefined; // 远程模型缓存，关闭弹窗时清空

/** 加载远程模型，并标记已导入 */
async function loadRemoteList(providerId: number) {
  const [models, imported] = await Promise.all([
    getRemoteModelList(providerId),
    getModelSimpleList(), // 已启用的模型，用于标记已导入
  ]);
  const importedSet = new Set(
    imported
      .filter((item) => item.providerId === providerId)
      .map((item) => item.model),
  );
  return models.map((model) => ({ model, imported: importedSet.has(model) }));
}

/** 处理选择变化 */
function handleCheckboxChange({ records }: { records: RemoteModel[] }) {
  checkedModels = records.map((item) => item.model);
}

const [Grid, gridApi] = useVbenVxeGrid({
  formOptions: {
    schema: useImportGridFormSchema(),
  },
  gridOptions: {
    columns: useImportGridColumns(),
    height: 480,
    keepSource: true,
    proxyConfig: {
      ajax: {
        query: async (_params, formValues) => {
          const data = modalApi.getData() as { id: number };
          if (!data?.id) {
            return [];
          }
          remoteList ??= await loadRemoteList(data.id);
          const keyword = String(formValues.model ?? '')
            .trim()
            .toLowerCase();
          return keyword
            ? remoteList.filter((item) =>
                item.model.toLowerCase().includes(keyword),
              )
            : remoteList;
        },
      },
    },
    rowConfig: {
      keyField: 'model',
      isHover: true,
    },
    toolbarConfig: {
      enabled: false,
    },
    checkboxConfig: {
      highlight: true,
      range: true,
      reserve: true,
      // 已导入的模型不可勾选
      checkMethod: ({ row }: { row: RemoteModel }) => !row.imported,
    },
    pagerConfig: {
      enabled: false,
    },
  } as VxeTableGridOptions<RemoteModel>,
  gridEvents: {
    checkboxChange: handleCheckboxChange,
    checkboxAll: handleCheckboxChange,
  },
});

const [Modal, modalApi] = useVbenModal({
  title: '选择要导入的模型',
  class: 'w-1/2',
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      // 关闭时清空缓存和选择状态
      remoteList = undefined;
      checkedModels = [];
      await gridApi.grid?.clearCheckboxRow();
    }
  },
  async onConfirm() {
    const data = modalApi.getData() as { id: number };
    if (checkedModels.length === 0) {
      ElMessage.warning('请选择要导入的模型');
      return;
    }
    modalApi.lock();
    try {
      const count = await importModels({
        providerId: data.id,
        models: checkedModels,
      });
      // 关闭并提示
      await modalApi.close();
      emit('success');
      ElMessage.success(`成功导入 ${count} 个模型`);
    } finally {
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
