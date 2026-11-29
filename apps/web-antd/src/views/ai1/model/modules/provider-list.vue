<script lang="ts" setup>
import type { AiModelProviderApi } from '#/api/ai1/model/provider';

import { computed, onMounted, ref } from 'vue';

import { confirm, useVbenModal } from '@vben/common-ui';
import { DICT_TYPE } from '@vben/constants';
import { getDictLabel } from '@vben/hooks';
import { IconifyIcon } from '@vben/icons';

import {
  Avatar,
  Button,
  Card,
  Empty,
  Input,
  message,
  Spin,
} from 'ant-design-vue';

import {
  deleteModelProvider,
  getModelProviderSimpleList,
} from '#/api/ai1/model/provider';
import { DictTag } from '#/components/dict-tag';
import { $t } from '#/locales';

import ProviderForm from './provider-form.vue';
import ProviderTest from './provider-test.vue';

/**
 * 模型供应商列表：搜索、选中，以及供应商的新增、修改、测试、删除
 *
 * 选中的供应商变化（默认选中、切换、删除后选中下一项），或供应商保存成功（平台、状态可能已变）时，触发 change
 */
defineOptions({ name: 'AiModelProviderList' });

const emit = defineEmits<{
  change: [provider?: AiModelProviderApi.Provider];
}>();
const loading = defineModel<boolean>('loading', { default: true }); // 列表的加载中

const [FormModal, formModalApi] = useVbenModal({
  connectedComponent: ProviderForm,
  destroyOnClose: true,
});
const [TestModal, testModalApi] = useVbenModal({
  connectedComponent: ProviderTest,
  destroyOnClose: true,
});

const list = ref<AiModelProviderApi.Provider[]>([]); // 列表的数据，包含禁用的供应商
const keyword = ref(''); // 搜索关键词
const selectedId = ref<number>(); // 选中的供应商编号

/** 按名称、平台过滤后的列表 */
const filteredList = computed(() => {
  const value = keyword.value.trim().toLowerCase();
  if (!value) {
    return list.value;
  }
  return list.value.filter((item) =>
    [
      item.name,
      item.platform,
      getDictLabel(DICT_TYPE.AI_PLATFORM, item.platform),
    ].some((text) => text?.toLowerCase().includes(value)),
  );
});

/** 查询列表：保留当前选中；选中的供应商不存在时，选中第一个 */
async function getList() {
  loading.value = true;
  try {
    list.value = await getModelProviderSimpleList();
  } finally {
    loading.value = false;
  }
  if (!list.value.some((item) => item.id === selectedId.value)) {
    selectedId.value = list.value[0]?.id;
  }
}

/** 通知父组件：当前选中的供应商（最新数据） */
function emitChange() {
  emit(
    'change',
    list.value.find((item) => item.id === selectedId.value),
  );
}

/** 点击切换供应商 */
function handleSelect(id: number) {
  if (id === selectedId.value) {
    return;
  }
  selectedId.value = id;
  emitChange();
}

/** 新增供应商 */
function handleCreate() {
  formModalApi.setData(null).open();
}

/** 修改供应商 */
function handleEdit(row: AiModelProviderApi.Provider) {
  formModalApi.setData({ id: row.id }).open();
}

/** 保存成功：刷新列表；选中的供应商平台、状态可能已变，始终通知父组件 */
async function handleFormSuccess() {
  await getList();
  emitChange();
}

/** 连通测试 */
function handleTest(row: AiModelProviderApi.Provider) {
  testModalApi.setData({ id: row.id, name: row.name }).open();
}

/**
 * 删除操作：其下有模型时由后端拒绝删除
 *
 * 删除的是当前选中项时，选中可见列表中的下一项（没有则上一项），都没有时由父组件展示空态；否则保留当前选中
 */
async function handleDelete(row: AiModelProviderApi.Provider) {
  try {
    await confirm($t('ui.actionMessage.deleteConfirm', [row.name]));
  } catch {
    return;
  }
  await deleteModelProvider(row.id!);
  message.success($t('ui.actionMessage.deleteSuccess', [row.name]));
  // 刷新列表
  const oldSelectedId = selectedId.value;
  if (row.id === oldSelectedId) {
    const visibleList = filteredList.value;
    const index = visibleList.findIndex((item) => item.id === row.id);
    selectedId.value = (visibleList[index + 1] ?? visibleList[index - 1])?.id;
  }
  await getList();
  if (selectedId.value !== oldSelectedId) {
    emitChange();
  }
}

/** 初始化：默认选中第一个 */
onMounted(async () => {
  await getList();
  emitChange();
});
</script>

<template>
  <Card class="h-full" :body-style="{ padding: '16px' }">
    <FormModal @success="handleFormSuccess" />
    <TestModal />
    <div class="mb-2.5 flex items-center justify-between">
      <span class="text-base font-bold">模型供应商</span>
      <Button
        v-access:code="['ai1:model-provider:create']"
        type="primary"
        ghost
        size="small"
        @click="handleCreate"
      >
        <IconifyIcon icon="lucide:plus" class="mr-1 inline-block" /> 新增
      </Button>
    </div>
    <Input
      v-model:value="keyword"
      placeholder="搜索供应商"
      allow-clear
      class="mb-2.5"
    >
      <template #prefix>
        <IconifyIcon icon="lucide:search" class="text-muted-foreground" />
      </template>
    </Input>
    <Spin :spinning="loading">
      <div class="provider-list">
        <div
          v-for="item in filteredList"
          :key="item.id"
          class="provider-item"
          :class="{ 'is-active': item.id === selectedId }"
          role="button"
          tabindex="0"
          @click="handleSelect(item.id!)"
          @keydown.enter.self="handleSelect(item.id!)"
        >
          <Avatar
            :size="36"
            shape="square"
            :src="item.avatar || undefined"
            class="provider-avatar flex-shrink-0"
          >
            {{ item.name?.charAt(0) }}
          </Avatar>
          <div class="min-w-0 flex-1">
            <div class="flex items-center justify-between gap-2">
              <span class="truncate font-medium" :title="item.name">
                {{ item.name }}
              </span>
              <DictTag :type="DICT_TYPE.COMMON_STATUS" :value="item.status" />
            </div>
            <div class="mt-1 flex items-center justify-between gap-2">
              <span class="truncate text-xs text-muted-foreground">
                {{
                  getDictLabel(DICT_TYPE.AI_PLATFORM, item.platform) ||
                  item.platform
                }}
              </span>
              <!-- 操作：悬停、键盘聚焦时显示；触摸设备与窄屏常显 -->
              <span class="provider-actions flex flex-shrink-0">
                <Button
                  v-access:code="['ai1:model-provider:update']"
                  type="link"
                  size="small"
                  class="!px-1"
                  @click.stop="handleEdit(item)"
                >
                  编辑
                </Button>
                <Button
                  v-access:code="['ai1:model-provider:update']"
                  type="link"
                  size="small"
                  class="!px-1"
                  @click.stop="handleTest(item)"
                >
                  测试
                </Button>
                <Button
                  v-access:code="['ai1:model-provider:delete']"
                  type="link"
                  danger
                  size="small"
                  class="!px-1"
                  @click.stop="handleDelete(item)"
                >
                  删除
                </Button>
              </span>
            </div>
          </div>
        </div>
        <Empty
          v-if="!loading && filteredList.length === 0"
          :image="Empty.PRESENTED_IMAGE_SIMPLE"
          :description="
            list.length === 0 ? '暂无模型供应商' : '没有匹配的供应商'
          "
        />
      </div>
    </Spin>
    <div class="mt-2.5 text-xs text-muted-foreground">
      共 {{ list.length }} 条
    </div>
  </Card>
</template>

<style scoped>
.provider-list {
  min-height: 120px;
  max-height: calc(100vh - 330px);
  overflow-y: auto;
}

.provider-item {
  display: flex;
  gap: 10px;
  align-items: center;
  padding: 8px 10px;
  margin-bottom: 4px;
  cursor: pointer;
  border: 1px solid transparent;
  border-radius: 6px;
}

.provider-item:hover {
  background-color: hsl(var(--accent));
}

.provider-item.is-active {
  background-color: hsl(var(--primary) / 10%);
  border-color: hsl(var(--primary) / 30%);
}

.provider-avatar {
  color: hsl(var(--primary));
  background-color: #fff;
  border: 1px solid hsl(var(--border));
}

.provider-avatar :deep(img) {
  box-sizing: border-box;
  padding: 12%;
  object-fit: contain;
}

/* 操作：默认隐藏（仍可 Tab 聚焦），悬停或卡片内有焦点时显示 */
.provider-actions {
  opacity: 0;
  transition: opacity 0.2s;
}

.provider-item:hover .provider-actions,
.provider-item:focus-within .provider-actions {
  opacity: 1;
}

/* 触摸设备没有悬停，操作常显 */
@media (hover: none) {
  .provider-actions {
    opacity: 1;
  }
}

/* 窄屏时左右堆叠：列表限制高度，避免把模型列表挤到很下方；操作常显 */
@media (width <= 991px) {
  .provider-list {
    max-height: 320px;
  }

  .provider-actions {
    opacity: 1;
  }
}
</style>
