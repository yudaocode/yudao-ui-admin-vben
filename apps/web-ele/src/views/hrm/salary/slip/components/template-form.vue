<script lang="ts" setup>
import type { HrmSalaryOptionRespVO } from '#/api/hrm/salary/config/option';
import type {
  HrmSalarySlipTemplateOptionVO,
  HrmSalarySlipTemplateSaveReqVO,
} from '#/api/hrm/salary/slip/template';

import { nextTick, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import {
  HrmSalaryOptionCategoryCode,
  HrmSalaryOptionCode,
  HrmSalarySlipTemplateOptionType,
} from '@vben/constants';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import {
  createSalarySlipTemplate,
  getSalarySlipTemplate,
  updateSalarySlipTemplate,
} from '#/api/hrm/salary/slip/template';

import SalaryOptionSelect from './salary-option-select.vue';
import TemplateOptionEditor from './template-option-editor.vue';

defineOptions({ name: 'HrmSalarySlipTemplateForm' });

const emit = defineEmits<{
  success: [id: number];
}>();

const salaryOptionList = ref<HrmSalaryOptionRespVO[]>([]);
const salaryOptionAllList = ref<HrmSalaryOptionRespVO[]>([]);
const selectedCodes = ref<number[]>([]);
const templateOptions = ref<HrmSalarySlipTemplateOptionVO[]>([]);
const optionSelectRef = ref<InstanceType<typeof SalaryOptionSelect>>();
const optionEditorRef = ref<InstanceType<typeof TemplateOptionEditor>>();

const [Form, formApi] = useVbenForm({
  commonConfig: {
    labelWidth: 104,
  },
  layout: 'horizontal',
  schema: [
    {
      component: 'Input',
      dependencies: {
        show: false,
        triggerFields: ['id'],
      },
      fieldName: 'id',
      label: '编号',
    },
    {
      component: 'Input',
      fieldName: 'name',
      label: '模板名称',
      rules: 'required',
      componentProps: {
        maxlength: 64,
        placeholder: '请输入模板名称',
      },
    },
    {
      component: 'Switch',
      defaultValue: false,
      fieldName: 'hideEmpty',
      label: '隐藏空项',
    },
  ],
  showDefaultActions: false,
});

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    const { valid } = await formApi.validate();
    if (!valid) {
      return;
    }
    const validateMessage = optionEditorRef.value?.validate();
    if (validateMessage) {
      ElMessage.warning(validateMessage);
      return;
    }
    modalApi.lock();
    try {
      const values = await formApi.getValues();
      const payload: HrmSalarySlipTemplateSaveReqVO = {
        hideEmpty: Boolean(values.hideEmpty),
        name: values.name,
        options: optionEditorRef.value?.getNormalizedOptions() || [],
      };
      if (values.id) {
        await updateSalarySlipTemplate({
          ...payload,
          id: values.id,
        });
        ElMessage.success('更新成功');
        await modalApi.close();
        emit('success', values.id);
        return;
      }
      const id = await createSalarySlipTemplate(payload);
      ElMessage.success('创建成功');
      await modalApi.close();
      emit('success', id);
    } finally {
      modalApi.unlock();
    }
  },
  async onOpenChange(isOpen) {
    if (!isOpen) {
      selectedCodes.value = [];
      templateOptions.value = [];
      return;
    }
    const { id } = modalApi.getData() as any;
    modalApi.setState({
      title: id ? '编辑工资条模板' : '新增工资条模板',
    });
    modalApi.lock();
    try {
      await formApi.reset();
      await nextTick();
      salaryOptionAllList.value = (await optionSelectRef.value?.init()) || [];
      salaryOptionList.value = salaryOptionAllList.value.filter(
        (item) => item.parentCode !== HrmSalaryOptionCategoryCode.ROOT,
      );
      selectedCodes.value = [HrmSalaryOptionCode.REAL_PAY];
      handleSelectedCodesChange(selectedCodes.value);
      if (id) {
        const data = await getSalarySlipTemplate(id);
        templateOptions.value = (data.options || []).map((item) => ({
          ...item,
          parentCode:
            item.parentCode === HrmSalaryOptionCategoryCode.ROOT
              ? undefined
              : item.parentCode,
        }));
        selectedCodes.value = templateOptions.value
          .filter(
            (item) => item.type !== HrmSalarySlipTemplateOptionType.CATEGORY,
          )
          .map((item) => item.code)
          .filter((code): code is number => code !== undefined);
        if (!selectedCodes.value.includes(HrmSalaryOptionCode.REAL_PAY)) {
          selectedCodes.value.push(HrmSalaryOptionCode.REAL_PAY);
          handleSelectedCodesChange(selectedCodes.value);
        }
        await formApi.setValues({
          hideEmpty: data.hideEmpty,
          id: data.id,
          name: data.name,
        });
      }
    } catch (error) {
      await modalApi.close();
      throw error;
    } finally {
      modalApi.unlock();
    }
  },
});

/** 同步所选薪资项 */
function handleSelectedCodesChange(codes: number[]) {
  templateOptions.value = templateOptions.value.filter(
    (item) =>
      item.type === HrmSalarySlipTemplateOptionType.CATEGORY ||
      (item.code !== undefined && codes.includes(item.code)),
  );
  codes.forEach((code) => {
    if (
      templateOptions.value.some(
        (item) =>
          item.type === HrmSalarySlipTemplateOptionType.ITEM &&
          item.code === code,
      )
    ) {
      return;
    }
    const salaryOption = salaryOptionList.value.find(
      (item) => item.code === code,
    );
    if (!salaryOption) {
      return;
    }
    const categoryCode =
      salaryOption.parentCode || HrmSalaryOptionCategoryCode.ROOT;
    ensureSalaryOptionCategory(categoryCode);
    templateOptions.value.push({
      code: salaryOption.code,
      hidden: false,
      name: salaryOption.name,
      parentCode: categoryCode,
      sort: getNextSort(),
      type: HrmSalarySlipTemplateOptionType.ITEM,
    });
  });
}

/** 补充薪资项分类 */
function ensureSalaryOptionCategory(categoryCode: number) {
  if (
    !categoryCode ||
    templateOptions.value.some(
      (item) =>
        item.type === HrmSalarySlipTemplateOptionType.CATEGORY &&
        item.code === categoryCode,
    )
  ) {
    return;
  }
  const category = salaryOptionAllList.value.find(
    (item) => item.code === categoryCode,
  );
  templateOptions.value.push({
    code: categoryCode,
    hidden: false,
    name: category?.name || '其他',
    parentCode: HrmSalaryOptionCategoryCode.ROOT,
    sort: getNextSort(),
    type: HrmSalarySlipTemplateOptionType.CATEGORY,
  });
}

/** 移除模板明细 */
function handleOptionRemove(option: HrmSalarySlipTemplateOptionVO) {
  if (
    option.type === HrmSalarySlipTemplateOptionType.ITEM &&
    option.code !== undefined
  ) {
    selectedCodes.value = selectedCodes.value.filter(
      (code) => code !== option.code,
    );
  }
}

/** 获取下一个排序值 */
function getNextSort() {
  return (
    Math.max(0, ...templateOptions.value.map((item) => item.sort || 0)) + 1
  );
}
</script>

<template>
  <Modal class="w-[1000px]">
    <Form />
    <div class="mb-4 mt-2">
      <div class="mb-2 text-sm font-medium">工资项</div>
      <SalaryOptionSelect
        ref="optionSelectRef"
        v-model="selectedCodes"
        :disabled-codes="[HrmSalaryOptionCode.REAL_PAY]"
        placeholder="请选择工资条项目"
        @change="handleSelectedCodesChange"
      />
    </div>
    <div>
      <div class="mb-2 text-sm font-medium">模板明细</div>
      <TemplateOptionEditor
        ref="optionEditorRef"
        v-model="templateOptions"
        @remove="handleOptionRemove"
      />
    </div>
  </Modal>
</template>
