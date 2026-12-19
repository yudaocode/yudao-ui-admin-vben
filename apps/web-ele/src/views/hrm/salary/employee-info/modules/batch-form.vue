<script lang="ts" setup>
import type { FormInstance } from 'element-plus';

import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { HrmSalaryEmployeeInfoUpdateListReqVO } from '#/api/hrm/salary/employee-info';
import type { DeptSimpleRespVO } from '#/api/system/dept';

import { reactive, ref, watch } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import {
  DICT_TYPE,
  HrmSalaryBatchAdjustType,
  HrmSalaryChangeReason,
  HrmSalaryOptionCategoryCode,
} from '@vben/constants';
import { getIntDictOptions } from '@vben/hooks';
import { handleTree } from '@vben/utils';

import dayjs from 'dayjs';
import {
  ElAlert,
  ElCol,
  ElDatePicker,
  ElForm,
  ElFormItem,
  ElInput,
  ElInputNumber,
  ElMessage,
  ElOption,
  ElRadio,
  ElRadioGroup,
  ElRow,
  ElSelect,
  ElTreeSelect,
} from 'element-plus';

import { useVbenVxeGrid } from '#/adapter/vxe-table';
import { getSalaryOptionSimpleList } from '#/api/hrm/salary/config/option';
import {
  getSalaryAdjustmentMinEffectDate,
  updateSalaryEmployeeInfoList,
} from '#/api/hrm/salary/employee-info';
import { getSimpleDeptList } from '#/api/system/dept';
import { EmployeeSelect as HrmEmployeeSelect } from '#/views/hrm/employee/components';

import { useBatchSalaryEditGridColumns } from '../data';

defineOptions({ name: 'HrmSalaryEmployeeInfoBatchForm' });

const emit = defineEmits<{
  success: [];
}>();

const formRef = ref<FormInstance>();
const formLoading = ref(false);
const minEffectDate = ref<string>();
const deptTree = ref<DeptSimpleRespVO[]>([]);
const deptTreeProps = {
  children: 'children',
  label: 'name',
};
const formData = ref<HrmSalaryEmployeeInfoUpdateListReqVO>(
  createDefaultFormData(),
);

const formRules = reactive({
  employeeIds: [
    {
      validator: async () => {
        if (
          formData.value.employeeIds.length > 0 ||
          formData.value.deptIds.length > 0
        ) {
          return;
        }
        throw new Error('至少需要选择一个部门或员工');
      },
      trigger: 'change',
    },
  ],
  type: [{ required: true, message: '调薪方式不能为空', trigger: 'change' }],
  changeReason: [
    { required: true, message: '调整原因不能为空', trigger: 'change' },
  ],
  effectTime: [
    { required: true, message: '生效日期不能为空', trigger: 'change' },
  ],
});

const [OptionGrid, optionGridApi] = useVbenVxeGrid({
  gridOptions: {
    border: true,
    columns: useBatchSalaryEditGridColumns(),
    data: [],
    maxHeight: 360,
    minHeight: 180,
    pagerConfig: { enabled: false },
    rowConfig: { keyField: 'code', isHover: true },
    toolbarConfig: { enabled: false },
  } as VxeTableGridOptions<any>,
});

/** 创建批量调薪默认表单数据 */
function createDefaultFormData(): HrmSalaryEmployeeInfoUpdateListReqVO {
  return {
    employeeIds: [],
    deptIds: [],
    type: HrmSalaryBatchAdjustType.PERCENT,
    changeReason: HrmSalaryChangeReason.ENTRY_SALARY,
    effectTime: dayjs().startOf('day').valueOf(),
    remark: '',
    salaryOptions: [],
  };
}

/** 是否为待生效调薪 */
function isPendingChange() {
  return dayjs(Number(formData.value.effectTime)).isAfter(dayjs(), 'day');
}

/** 禁用早于最早生效日期的日期 */
function disabledEffectDate(date: Date) {
  return (
    !!minEffectDate.value &&
    dayjs(date).isBefore(dayjs(minEffectDate.value), 'day')
  );
}

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    if (!formRef.value) {
      return;
    }
    await formRef.value.validate();
    modalApi.lock();
    try {
      formLoading.value = true;
      const data = await updateSalaryEmployeeInfoList(formData.value);
      const successCount = data.successEmployeeIds.length;
      const failureCount = Object.keys(data.failureEmployeeReasons).length;
      const content = `批量调薪完成：成功 ${successCount} 人，失败 ${failureCount} 人`;
      if (failureCount === 0) {
        ElMessage.success(content);
      } else if (successCount > 0) {
        ElMessage.warning(content);
      } else {
        ElMessage.error(content);
      }
      if (successCount > 0) {
        await modalApi.close();
        emit('success');
      }
    } finally {
      formLoading.value = false;
      modalApi.unlock();
    }
  },
  async onOpenChange(isOpen) {
    if (!isOpen) {
      formData.value = createDefaultFormData();
      formRef.value?.clearValidate();
      return;
    }
    formData.value = createDefaultFormData();
    formData.value.employeeIds = [...((modalApi.getData() as number[]) || [])];
    formLoading.value = true;
    optionGridApi.setLoading(true);
    try {
      const [options, adjustmentMinEffectDate, deptList] = await Promise.all([
        getSalaryOptionSimpleList(true),
        getSalaryAdjustmentMinEffectDate(),
        getSimpleDeptList(),
      ]);
      deptTree.value = handleTree(deptList);
      formData.value.salaryOptions = options
        .filter(
          (option) =>
            option.parentCode === HrmSalaryOptionCategoryCode.BASIC_SALARY,
        )
        .map((option) => ({ code: option.code, name: option.name, value: 0 }));
      minEffectDate.value = adjustmentMinEffectDate || undefined;
    } finally {
      formLoading.value = false;
      optionGridApi.setLoading(false);
    }
  },
  title: '批量调薪',
});

watch(
  () => formData.value.salaryOptions,
  (rows) => {
    optionGridApi.setGridOptions({ data: rows || [] });
  },
  { immediate: true },
);
</script>

<template>
  <Modal class="w-[980px]">
    <ElForm
      ref="formRef"
      :model="formData"
      :rules="formRules"
      class="mx-4"
      label-width="104px"
    >
      <ElRow :gutter="20">
        <ElCol :span="12">
          <ElFormItem label="部门范围">
            <ElTreeSelect
              v-model="formData.deptIds"
              :data="deptTree"
              :props="deptTreeProps"
              check-strictly
              clearable
              class="w-full"
              default-expand-all
              filterable
              multiple
              node-key="id"
              placeholder="请选择调薪部门"
              @change="formRef?.validateField('employeeIds')"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="指定员工" prop="employeeIds">
            <HrmEmployeeSelect
              v-model="formData.employeeIds"
              class="w-full"
              multiple
              placeholder="请选择调薪员工"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="调整原因" prop="changeReason">
            <ElSelect
              v-model="formData.changeReason"
              class="w-full"
              placeholder="请选择调整原因"
            >
              <ElOption
                v-for="item in getIntDictOptions(
                  DICT_TYPE.HRM_SALARY_CHANGE_REASON,
                )"
                :key="String(item.value)"
                :label="item.label"
                :value="item.value"
              />
            </ElSelect>
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="生效日期" prop="effectTime">
            <ElDatePicker
              v-model="formData.effectTime"
              :disabled-date="disabledEffectDate"
              class="w-full!"
              type="date"
              value-format="x"
            />
          </ElFormItem>
        </ElCol>
      </ElRow>

      <ElAlert
        v-if="isPendingChange()"
        class="mb-4"
        show-icon
        title="批量调整将在生效日期前保持待生效，不会提前修改所选员工的薪资档案。"
        type="warning"
      />

      <ElFormItem label="调薪方式" prop="type">
        <ElRadioGroup v-model="formData.type">
          <ElRadio :value="HrmSalaryBatchAdjustType.PERCENT">
            按比例调薪
          </ElRadio>
          <ElRadio :value="HrmSalaryBatchAdjustType.AMOUNT">按金额调薪</ElRadio>
        </ElRadioGroup>
      </ElFormItem>

      <OptionGrid class="w-full">
        <template #valueHeader>
          {{
            formData.type === HrmSalaryBatchAdjustType.PERCENT
              ? '调薪比例'
              : '调薪金额'
          }}
        </template>
        <template #value="{ row }">
          <div class="flex items-center justify-center gap-2">
            <ElInputNumber
              v-model="row.value"
              :controls="false"
              :max="
                formData.type === HrmSalaryBatchAdjustType.PERCENT
                  ? 9999.99
                  : 9999999.99
              "
              :precision="2"
              class="w-[180px]"
            />
            <span>{{
              formData.type === HrmSalaryBatchAdjustType.PERCENT ? '%' : '元'
            }}</span>
          </div>
        </template>
      </OptionGrid>

      <ElFormItem class="mt-4" label="备注" prop="remark">
        <ElInput
          v-model="formData.remark"
          :maxlength="500"
          :rows="3"
          show-word-limit
          type="textarea"
        />
      </ElFormItem>
    </ElForm>
  </Modal>
</template>
