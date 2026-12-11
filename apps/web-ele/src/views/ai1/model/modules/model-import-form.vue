<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type {
  AiModelProviderImportModelsReqVO,
  AiModelProviderRemoteModelRespVO,
} from '#/api/ai1/model/provider';

import { computed, nextTick, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { ElInputNumber, ElMessage, ElTag } from 'element-plus';

import { useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  getImportedModelList,
  getRemoteModelList,
  importModelList,
} from '#/api/ai1/model/provider';

import { useImportGridColumns, useImportGridFormSchema } from '../data';

/** AI 远程模型导入弹窗 */
defineOptions({ name: 'AiModelImportForm' });

const emit = defineEmits<{ success: [] }>();

/** 远程模型 */
interface RemoteModel extends AiModelProviderRemoteModelRespVO {
  imported: boolean; // 是否已导入
  contextTokens?: number; // 上下文窗口，导入时必填；供应商返回的元数据预填，可更正
  maxOutputTokens?: number; // 输出 Token 上限，导入时必填；供应商返回的元数据预填，可更正
}

let remoteList: RemoteModel[] | undefined; // 远程模型缓存，关闭弹窗时清空
const checkedCount = ref(0); // 已勾选数量，用于确认按钮

/** 加载远程模型，并标记已导入 */
async function loadRemoteList(providerId: number) {
  const [models, imported] = await Promise.all([
    getRemoteModelList(providerId),
    getImportedModelList(providerId), // 该供应商已有的模型，含已停用的，用于标记已导入
  ]);
  // 与后端导入时的判重一致：两边都去掉首尾空白再比较
  const importedSet = new Set(imported.map((model) => model.trim()));
  return models.map((item) => ({
    ...item,
    imported: importedSet.has(item.model.trim()),
  }));
}

/** 取出已勾选的模型：当前列表的勾选 + 被搜索隐藏的保留勾选，按标识去重 */
function getCheckedModels() {
  const records = [
    ...gridApi.grid.getCheckboxRecords(),
    ...gridApi.grid.getCheckboxReserveRecords(),
  ] as RemoteModel[];
  return [...new Map(records.map((item) => [item.model, item])).values()];
}

/** 处理选择变化 */
async function handleCheckboxChange() {
  // Shift 范围勾选在下一个 tick 才写入表格
  await nextTick();
  checkedCount.value = getCheckedModels().length;
}

const [Grid, gridApi] = useVbenVxeGrid({
  formOptions: {
    schema: useImportGridFormSchema(),
    // 搜索、重置使用 query：reload 会清空 reserve 保留的勾选
    handleSubmit: async () => {
      await gridApi.query();
    },
    handleReset: async () => {
      await gridApi.formApi.reset();
      await gridApi.formApi.submit();
    },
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

const confirmText = computed(() => `导 入（${checkedCount.value}）`);

const [Modal, modalApi] = useVbenModal({
  title: '选择要导入的模型',
  class: 'w-[900px]',
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      // 关闭时清空缓存和选择状态
      remoteList = undefined;
      checkedCount.value = 0;
      await gridApi.grid?.clearCheckboxRow();
      await gridApi.grid?.clearCheckboxReserve();
    }
  },
  async onConfirm() {
    const data = modalApi.getData() as { id: number };
    const checkedModels = getCheckedModels();
    if (checkedModels.length === 0) {
      ElMessage.warning('请选择要导入的模型');
      return;
    }
    // 导入接口要求每个模型带上下文窗口、输出 Token 上限
    const models: AiModelProviderImportModelsReqVO['models'] = [];
    for (const item of checkedModels) {
      if (!item.contextTokens || !item.maxOutputTokens) {
        // 缺填的模型不在本次查询结果里（被搜索隐藏）时：清空搜索并重新查询（query 保留勾选和已填的值），再滚动到该行。
        // 用 getTableData().fullData 判断，它就是本次加载的数据；getRowById 读的行缓存会保留历史行
        const loaded = gridApi.grid
          .getTableData()
          .fullData.some((row: RemoteModel) => row.model === item.model);
        if (!loaded) {
          await gridApi.formApi.reset();
          await gridApi.query();
          await gridApi.grid.scrollToRow(item);
        }
        ElMessage.warning(
          `请填写模型 ${item.model} 的上下文窗口、输出 Token 上限`,
        );
        return;
      }
      models.push({
        model: item.model,
        contextTokens: item.contextTokens,
        maxOutputTokens: item.maxOutputTokens,
      });
    }
    modalApi.lock();
    try {
      const count = await importModelList({ providerId: data.id, models });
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
  <Modal :confirm-text="confirmText" :confirm-disabled="checkedCount === 0">
    <Grid>
      <template #contextTokens="{ row }">
        <ElInputNumber
          v-if="!row.imported"
          v-model="row.contextTokens"
          :min="1"
          :precision="0"
          :controls="false"
          placeholder="必填"
          class="!w-full"
        />
      </template>
      <template #maxOutputTokens="{ row }">
        <ElInputNumber
          v-if="!row.imported"
          v-model="row.maxOutputTokens"
          :min="1"
          :precision="0"
          :controls="false"
          placeholder="必填"
          class="!w-full"
        />
      </template>
      <template #imported="{ row }">
        <ElTag v-if="row.imported" type="info">已导入</ElTag>
      </template>
      <template #empty>
        <span class="text-muted-foreground">远程暂未返回可用模型</span>
      </template>
    </Grid>
  </Modal>
</template>
