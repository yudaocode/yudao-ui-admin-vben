<script lang="ts" setup>
import type {
  AiKnowledgeRespVO,
  AiKnowledgeSaveReqVO,
} from '#/api/ai1/knowledge';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import { CommonStatusEnum } from '@vben/constants';
import { merge } from '@vben/utils';

import { ElMessage, ElTabPane, ElTabs } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import {
  createKnowledgeMy,
  getKnowledge,
  updateKnowledgeMy,
} from '#/api/ai1/knowledge';
import { $t } from '#/locales';

import {
  getDefaultDedupConfig,
  getDefaultParseConfig,
  getDefaultSearchConfig,
  KnowledgeRetrievalModeEnum,
} from '../constants';
import {
  useBasicFormSchema,
  useParseFormSchema,
  useSearchFormSchema,
} from './data';

/** AI 知识库表单：居中弹窗，基本信息／检索／解析三个页签；detail 时只读，读取权限同知识库详情接口 */
defineOptions({ name: 'KnowledgeForm' });

const emit = defineEmits(['success']);

type FormType = 'create' | 'detail' | 'update';
type TabKey = 'basic' | 'parse' | 'search';

const formType = ref<FormType>('create'); // 表单的类型：create 新增；update 修改；detail 只读查看（管理、市场）
const activeTab = ref<TabKey>('basic'); // 当前页签
const isDetail = computed(() => formType.value === 'detail');
const getTitle = computed(() => {
  if (formType.value === 'detail') {
    return '查看知识库';
  }
  return formType.value === 'update'
    ? $t('ui.actionTitle.edit', ['知识库'])
    : $t('ui.actionTitle.create', ['知识库']);
});

const commonConfig = {
  componentProps: {
    class: 'w-full',
  },
  labelWidth: 120,
};
const [BasicForm, basicFormApi] = useVbenForm({
  commonConfig,
  layout: 'horizontal',
  schema: useBasicFormSchema(),
  showDefaultActions: false,
});
const [SearchForm, searchFormApi] = useVbenForm({
  commonConfig,
  layout: 'horizontal',
  schema: useSearchFormSchema(),
  showDefaultActions: false,
});
const [ParseForm, parseFormApi] = useVbenForm({
  commonConfig,
  layout: 'horizontal',
  schema: useParseFormSchema(),
  showDefaultActions: false,
});
const forms: { api: typeof basicFormApi; tab: TabKey }[] = [
  { tab: 'basic', api: basicFormApi },
  { tab: 'search', api: searchFormApi },
  { tab: 'parse', api: parseFormApi },
];

/** 默认表单数据，与后端缺省值一致 */
function createDefaultFormData(): Partial<AiKnowledgeRespVO> {
  return {
    name: '',
    status: CommonStatusEnum.ENABLE,
    retrievalMode: KnowledgeRetrievalModeEnum.VECTOR,
    searchConfig: getDefaultSearchConfig(),
    parseConfig: getDefaultParseConfig(),
    dedupConfig: getDefaultDedupConfig(),
  };
}

/** 设置三个页签的表单值、只读状态 */
async function setFormValues(data: Partial<AiKnowledgeRespVO>) {
  for (const { api } of forms) {
    api.setState({
      commonConfig: { ...commonConfig, disabled: isDetail.value },
    });
    await api.resetForm();
    await api.setValues(data);
  }
}

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    // 校验表单：失败时切到所在页签
    for (const { tab, api } of forms) {
      const { valid } = await api.validate();
      if (!valid) {
        activeTab.value = tab;
        return;
      }
    }
    modalApi.lock();
    try {
      const [basic, search, parse] = await Promise.all(
        forms.map(({ api }) => api.getValues()),
      );
      const data = merge(basic, search, parse) as AiKnowledgeSaveReqVO;
      await (formType.value === 'create'
        ? createKnowledgeMy(data)
        : updateKnowledgeMy(data));
      // 关闭并提示
      await modalApi.close();
      emit('success');
      ElMessage.success($t('ui.actionMessage.operationSuccess'));
    } finally {
      modalApi.unlock();
    }
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      return;
    }
    const data = modalApi.getData() as
      | undefined
      | { id?: number; type: FormType };
    formType.value = data?.type || 'create';
    activeTab.value = 'basic';
    modalApi.setState({ showConfirmButton: !isDetail.value });
    // 新增：设置默认值；修改、查看：加载详情
    if (!data?.id) {
      await setFormValues(createDefaultFormData());
      return;
    }
    modalApi.lock();
    try {
      const knowledge = await getKnowledge(data.id);
      await setFormValues(merge(knowledge, createDefaultFormData()));
    } finally {
      modalApi.unlock();
    }
  },
});
</script>

<template>
  <Modal :title="getTitle" class="w-[720px]">
    <ElTabs v-model="activeTab" class="mx-4">
      <ElTabPane name="basic" label="基本信息" />
      <ElTabPane name="search" label="检索" />
      <ElTabPane name="parse" label="解析" />
    </ElTabs>
    <div v-show="activeTab === 'basic'">
      <BasicForm class="mx-4" />
    </div>
    <div v-show="activeTab === 'search'">
      <SearchForm class="mx-4" />
    </div>
    <div v-show="activeTab === 'parse'">
      <ParseForm class="mx-4" />
    </div>
  </Modal>
</template>
