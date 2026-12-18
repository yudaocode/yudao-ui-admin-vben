<script lang="ts" setup>
import type { FormInstance, Rule } from 'ant-design-vue/es/form';
import type { Dayjs } from 'dayjs';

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
import {
  fromTimestampPickerValue,
  handleTree,
  toTimestampPickerValue,
} from '@vben/utils';

import {
  Alert,
  Col,
  DatePicker,
  Form,
  Input,
  InputNumber,
  message,
  Radio,
  Row,
  Select,
  TreeSelect,
} from 'ant-design-vue';
import dayjs from 'dayjs';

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
const formData = ref<HrmSalaryEmployeeInfoUpdateListReqVO>(
  createDefaultFormData(),
);
const formRules = reactive<Record<string, Rule[]>>({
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
function disabledEffectDate(current: Dayjs) {
  return (
    !!minEffectDate.value && current.isBefore(dayjs(minEffectDate.value), 'day')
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
        message.success(content);
      } else if (successCount > 0) {
        message.warning(content);
      } else {
        message.error(content);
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
    <Form
      ref="formRef"
      :model="formData"
      :rules="formRules"
      class="mx-4"
      label-width="104px"
    >
      <Row :gutter="20">
        <Col :span="12">
          <Form.Item label="部门范围">
            <TreeSelect
              v-model:value="formData.deptIds"
              :field-names="{
                label: 'name',
                value: 'id',
                children: 'children',
              }"
              :tree-data="deptTree"
              allow-clear
              class="w-full"
              multiple
              placeholder="请选择调薪部门"
              show-search
              tree-node-filter-prop="name"
              tree-default-expand-all
              @change="formRef?.validateFields(['employeeIds'])"
            />
          </Form.Item>
        </Col>
        <Col :span="12">
          <Form.Item label="指定员工" name="employeeIds">
            <HrmEmployeeSelect
              v-model="formData.employeeIds"
              class="w-full"
              multiple
              placeholder="请选择调薪员工"
            />
          </Form.Item>
        </Col>
        <Col :span="12">
          <Form.Item label="调整原因" name="changeReason">
            <Select
              v-model:value="formData.changeReason"
              :options="getIntDictOptions(DICT_TYPE.HRM_SALARY_CHANGE_REASON)"
              class="w-full"
              placeholder="请选择调整原因"
            />
          </Form.Item>
        </Col>
        <Col :span="12">
          <Form.Item label="生效日期" name="effectTime">
            <DatePicker
              :value="toTimestampPickerValue(formData.effectTime)"
              :disabled-date="disabledEffectDate"
              class="w-full"
              value-format="x"
              @update:value="
                formData.effectTime = fromTimestampPickerValue($event)
              "
            />
          </Form.Item>
        </Col>
      </Row>

      <Alert
        v-if="isPendingChange()"
        class="mb-4"
        message="批量调整将在生效日期前保持待生效，不会提前修改所选员工的薪资档案。"
        show-icon
        type="warning"
      />

      <Form.Item label="调薪方式" name="type">
        <Radio.Group v-model:value="formData.type">
          <Radio :value="HrmSalaryBatchAdjustType.PERCENT">按比例调薪</Radio>
          <Radio :value="HrmSalaryBatchAdjustType.AMOUNT">按金额调薪</Radio>
        </Radio.Group>
      </Form.Item>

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
            <InputNumber
              v-model:value="row.value"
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

      <Form.Item class="mt-4" label="备注" name="remark">
        <Input.TextArea
          v-model:value="formData.remark"
          :maxlength="500"
          :rows="3"
          show-count
        />
      </Form.Item>
    </Form>
  </Modal>
</template>
