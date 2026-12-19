<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus';

import type {
  FmsVoucherTemplateEntryVO,
  FmsVoucherTemplateRespVO,
  FmsVoucherTemplateSaveReqVO,
} from '#/api/fms/config/voucher-template';
import type { FmsVoucherTemplateCategoryRespVO } from '#/api/fms/config/voucher-template-category';

import { reactive, ref } from 'vue';

import {
  ElButton,
  ElCheckbox,
  ElDialog,
  ElForm,
  ElFormItem,
  ElInput,
  ElMessage,
} from 'element-plus';

import {
  createVoucherTemplate,
  updateVoucherTemplate,
} from '#/api/fms/config/voucher-template';
import { getSimpleVoucherTemplateCategoryList } from '#/api/fms/config/voucher-template-category';

import CategorySelect from './category-select.vue';

defineOptions({ name: 'FmsVoucherTemplateSaveForm' });

const emit = defineEmits<{ success: [] }>();

const dialogVisible = ref(false);
const submitting = ref(false);
const accountSetId = ref<number>();
const sourceEntries = ref<FmsVoucherTemplateEntryVO[]>([]);
const categories = ref<FmsVoucherTemplateCategoryRespVO[]>([]);
const saveMoney = ref(false); // 是否保存数量、单价和借贷金额
const formRef = ref<FormInstance>();
const formData = reactive({
  id: undefined as number | undefined,
  categoryId: undefined as number | undefined,
  name: '',
});
const formRules: FormRules = {
  categoryId: [
    { required: true, message: '请选择模板分类', trigger: 'change' },
  ],
  name: [{ required: true, message: '请输入模板名称', trigger: 'blur' }],
};

/** 打开弹窗 */
async function open(
  id: number,
  entries: FmsVoucherTemplateEntryVO[],
  template?: FmsVoucherTemplateRespVO,
) {
  // 1. 保存账套和来源凭证分录
  accountSetId.value = id;
  sourceEntries.value = entries.map((entry) => ({
    ...entry,
    auxiliaries: (entry.auxiliaries ?? []).map((item) => ({ ...item })),
  }));

  // 2. 重置模板和分类表单，编辑时回显模板并保留金额
  formData.id = template?.id;
  formData.categoryId = template?.categoryId;
  formData.name = template?.name || '';
  saveMoney.value = Boolean(template);

  // 3. 查询模板分类，新增时默认选择首个分类
  await getCategoryList();
  formData.categoryId ??= categories.value[0]?.id;
  dialogVisible.value = true;
}

/** 加载模板分类列表 */
async function getCategoryList() {
  if (!accountSetId.value) {
    return;
  }
  categories.value = await getSimpleVoucherTemplateCategoryList(
    accountSetId.value,
  );
}

/** 同步模板分类列表，并清理已删除的当前选项 */
function handleCategoryChange(
  nextCategories: FmsVoucherTemplateCategoryRespVO[],
) {
  categories.value = nextCategories;
  if (
    formData.categoryId &&
    !nextCategories.some((item) => item.id === formData.categoryId)
  ) {
    formData.categoryId = undefined;
  }
}

/** 提交表单 */
async function submitForm() {
  // 1. 校验模板表单
  if (!formRef.value) {
    return;
  }
  try {
    await formRef.value.validate();
  } catch {
    return;
  }
  if (!accountSetId.value || !formData.categoryId) {
    return;
  }

  // 2. 保存凭证模板
  submitting.value = true;
  try {
    const data: FmsVoucherTemplateSaveReqVO = {
      id: formData.id,
      accountSetId: accountSetId.value,
      categoryId: formData.categoryId,
      name: formData.name,
      entries: sourceEntries.value.map((entry) => ({
        ...entry,
        quantity: saveMoney.value ? entry.quantity : undefined,
        unitPrice: saveMoney.value ? entry.unitPrice : undefined,
        debitAmount: saveMoney.value ? entry.debitAmount : undefined,
        creditAmount: saveMoney.value ? entry.creditAmount : undefined,
        auxiliaries: (entry.auxiliaries ?? []).map((item) => ({
          typeId: item.typeId,
          itemId: item.itemId,
        })),
      })),
    };
    await (formData.id
      ? updateVoucherTemplate(data)
      : createVoucherTemplate(data));
    ElMessage.success('保存成功');
    dialogVisible.value = false;
    emit('success');
  } finally {
    submitting.value = false;
  }
}

/** 供父组件打开表单弹窗 */
defineExpose({ open });
</script>

<template>
  <ElDialog
    v-model="dialogVisible"
    destroy-on-close
    :title="formData.id ? '编辑凭证模板' : '新增凭证模板'"
    width="480px"
  >
    <ElForm
      ref="formRef"
      label-width="90px"
      :model="formData"
      :rules="formRules"
    >
      <ElFormItem label="模板分类" prop="categoryId">
        <CategorySelect
          v-model="formData.categoryId"
          :account-set-id="accountSetId"
          :categories="categories"
          @change="handleCategoryChange"
        />
      </ElFormItem>
      <ElFormItem label="模板名称" prop="name">
        <ElInput
          v-model="formData.name"
          :maxlength="255"
          placeholder="请输入模板名称"
        />
      </ElFormItem>
      <ElFormItem label="保存金额">
        <ElCheckbox v-model="saveMoney">保留数量、单价和借贷金额</ElCheckbox>
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton :loading="submitting" type="primary" @click="submitForm">
        确 定
      </ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </ElDialog>
</template>
