<!-- 员工定薪和调薪表单 -->
<script lang="ts" setup>
import type { FormInstance } from 'ant-design-vue';
import type { Rule } from 'ant-design-vue/es/form';
import type { Dayjs } from 'dayjs';

import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type {
  HrmSalaryChangeOptionVO,
  HrmSalaryChangeTemplateRespVO,
} from '#/api/hrm/salary/config/change-template';
import type {
  HrmSalaryOptionRespVO,
  HrmSalaryOptionValueVO,
} from '#/api/hrm/salary/config/option';
import type { HrmSalaryEmployeeInfoUpdateReqVO } from '#/api/hrm/salary/employee-info';

import { computed, reactive, ref, watch } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import {
  DICT_TYPE,
  HrmSalaryChangeReason,
  HrmSalaryOptionCategoryCode,
  HrmSalaryRecordType,
} from '@vben/constants';
import { getIntDictOptions } from '@vben/hooks';
import { fromTimestampPickerValue, toTimestampPickerValue } from '@vben/utils';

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
} from 'ant-design-vue';
import dayjs from 'dayjs';

import { useVbenVxeGrid } from '#/adapter/vxe-table';
import { getSalaryChangeRecord } from '#/api/hrm/salary/change-record';
import { getSalaryChangeTemplateList } from '#/api/hrm/salary/config/change-template';
import { getSalaryOptionSimpleList } from '#/api/hrm/salary/config/option';
import {
  getSalaryAdjustmentMinEffectDate,
  getSalaryEmployeeInfo,
  updateSalaryEmployeeInfo,
} from '#/api/hrm/salary/employee-info';
import { $t } from '#/locales';
import { EmployeeSelect as HrmEmployeeSelect } from '#/views/hrm/employee/components';

import { ChangeTemplateSelect } from '../components';
import { useSalaryEditOptionGridColumns } from '../data';

defineOptions({ name: 'HrmSalaryEmployeeInfoForm' });

const emit = defineEmits<{
  success: [];
}>();

const formRef = ref<FormInstance>();
const formLoading = ref(false);
const dialogTitle = ref('定薪/调薪');
const employeeDisabled = ref(false);
const salaryOptionList = ref<HrmSalaryOptionRespVO[]>([]);
const salaryTemplateList = ref<HrmSalaryChangeTemplateRespVO[]>([]);
const selectedTemplateId = ref<number>();
const minEffectDate = ref<string>();
const beforeTotal = ref(0);
const probationBeforeTotal = ref(0);
let salaryDraftMap = new Map<number, HrmSalaryOptionValueVO>();
let probationDraftMap = new Map<number, HrmSalaryOptionValueVO>();

const formData = ref<HrmSalaryEmployeeInfoUpdateReqVO>(createDefaultFormData());
const formRules = reactive<Record<string, Rule[]>>({
  employeeId: [{ required: true, message: '员工不能为空', trigger: 'change' }],
  recordType: [
    { required: true, message: '记录类型不能为空', trigger: 'change' },
  ],
  changeReason: [
    { required: true, message: '调整原因不能为空', trigger: 'change' },
  ],
  effectTime: [
    { required: true, message: '生效日期不能为空', trigger: 'change' },
  ],
});

const salaryOptionRows = computed(() => {
  const regularOptions = formData.value.salaryOptions || [];
  const probationOptions = formData.value.probationSalaryOptions || [];
  const regularOptionMap = new Map(
    regularOptions.map((option) => [option.code, option]),
  );
  const probationOptionMap = new Map(
    probationOptions.map((option) => [option.code, option]),
  );
  const optionCodes = [
    ...new Set([
      ...regularOptions.map((option) => option.code),
      ...probationOptions.map((option) => option.code),
    ]),
  ];
  return optionCodes.map((code) => ({
    code,
    name:
      regularOptionMap.get(code)?.name || probationOptionMap.get(code)?.name,
    regularOption: regularOptionMap.get(code) || { code, value: 0 },
    probationOption: probationOptionMap.get(code) || { code, value: 0 },
  }));
});

const showChangeFields = computed(
  () => formData.value.recordType === HrmSalaryRecordType.CHANGE,
);

const [OptionGrid, optionGridApi] = useVbenVxeGrid({
  gridOptions: {
    border: true,
    columns: useSalaryEditOptionGridColumns(),
    data: [],
    maxHeight: 360,
    minHeight: 180,
    pagerConfig: { enabled: false },
    rowConfig: { keyField: 'code', isHover: true },
    toolbarConfig: { enabled: false },
  } as VxeTableGridOptions<any>,
});

/** 是否为待生效调薪 */
function isPendingChange() {
  return (
    formData.value.recordType === HrmSalaryRecordType.CHANGE &&
    !!formData.value.effectTime &&
    dayjs(Number(formData.value.effectTime)).isAfter(dayjs(), 'day')
  );
}

/** 禁用早于最早生效日期的日期 */
function disabledEffectDate(current: Dayjs) {
  return (
    !!minEffectDate.value && current.isBefore(dayjs(minEffectDate.value), 'day')
  );
}

/** 创建定薪调薪默认表单数据 */
function createDefaultFormData(): HrmSalaryEmployeeInfoUpdateReqVO {
  return {
    employeeId: undefined,
    recordType: HrmSalaryRecordType.FIXED,
    changeReason: HrmSalaryChangeReason.ENTRY_SALARY,
    effectTime: dayjs().startOf('month').valueOf(),
    remark: '',
    salaryOptions: [],
    probationSalaryOptions: [],
  };
}

/** 构建默认薪资项值 */
function buildDefaultOptionValues() {
  return salaryOptionList.value.map((item) => ({
    code: item.code,
    name: item.name,
    value: 0,
  }));
}

/** 重置薪资项草稿 */
function resetDraftMaps(
  salaryOptions: HrmSalaryOptionValueVO[] = [],
  probationSalaryOptions: HrmSalaryOptionValueVO[] = [],
) {
  salaryDraftMap = new Map(
    salaryOptions
      .filter((item) => item.code !== undefined)
      .map((item) => [item.code as number, { ...item }]),
  );
  probationDraftMap = new Map(
    probationSalaryOptions
      .filter((item) => item.code !== undefined)
      .map((item) => [item.code as number, { ...item }]),
  );
}

/** 同步表单薪资项到草稿 */
function syncDraftMaps() {
  for (const item of formData.value.salaryOptions || []) {
    if (item.code !== undefined) {
      salaryDraftMap.set(item.code, { ...item });
    }
  }
  for (const item of formData.value.probationSalaryOptions || []) {
    if (item.code !== undefined) {
      probationDraftMap.set(item.code, { ...item });
    }
  }
}

/** 获取所选模板的薪资项 */
function getSelectedOptionDefinitions(): HrmSalaryChangeOptionVO[] {
  const template = salaryTemplateList.value.find(
    (item) => item.id === selectedTemplateId.value,
  );
  if (template?.options?.length) {
    const enabledOptions = new Map(
      salaryOptionList.value.map((item) => [item.code, item]),
    );
    return template.options
      .filter((item) => enabledOptions.has(item.code))
      .map((item) => ({
        code: item.code,
        name: enabledOptions.get(item.code)!.name,
      }));
  }
  return salaryOptionList.value.map((item) => ({
    code: item.code,
    name: item.name,
  }));
}

/** 按所选模板构建薪资项值 */
function buildSelectedOptions(draftMap: Map<number, HrmSalaryOptionValueVO>) {
  return getSelectedOptionDefinitions()
    .filter((item) => item.code !== undefined)
    .map((item) => {
      const current = draftMap.get(item.code as number);
      return {
        code: item.code,
        name: item.name || current?.name,
        value: current?.value ?? 0,
      };
    });
}

/** 应用所选调薪模板 */
function applySelectedTemplate(syncDraft = true) {
  if (syncDraft) {
    syncDraftMaps();
  }
  formData.value.salaryOptions = buildSelectedOptions(salaryDraftMap);
  formData.value.probationSalaryOptions =
    buildSelectedOptions(probationDraftMap);
}

/** 选中默认调薪模板 */
function selectDefaultTemplate() {
  selectedTemplateId.value = salaryTemplateList.value.find(
    (item) => item.defaultStatus,
  )?.id;
}

/** 加载薪资项、调薪模板和最早生效日期 */
async function loadSimpleData() {
  const [options, templates, adjustmentMinEffectDate] = await Promise.all([
    getSalaryOptionSimpleList(true),
    getSalaryChangeTemplateList(),
    getSalaryAdjustmentMinEffectDate(),
  ]);
  salaryOptionList.value = options.filter(
    (item) =>
      item.parentCode !== HrmSalaryOptionCategoryCode.ROOT &&
      item.calculateEnabled,
  );
  salaryTemplateList.value = templates || [];
  minEffectDate.value = adjustmentMinEffectDate || undefined;
  selectDefaultTemplate();
}

/** 加载员工薪资档案 */
async function loadSalaryEmployee() {
  if (!formData.value.employeeId) {
    return;
  }
  formLoading.value = true;
  try {
    const salaryEmployee = await getSalaryEmployeeInfo(
      formData.value.employeeId,
    );
    if (salaryEmployee?.id) {
      formData.value.recordType = HrmSalaryRecordType.CHANGE;
      beforeTotal.value = salaryEmployee.regularSalary || 0;
      probationBeforeTotal.value = salaryEmployee.probationSalary || 0;
      resetDraftMaps(
        salaryEmployee.salaryOptions?.length
          ? salaryEmployee.salaryOptions
          : buildDefaultOptionValues(),
        salaryEmployee.probationSalaryOptions?.length
          ? salaryEmployee.probationSalaryOptions
          : buildDefaultOptionValues(),
      );
    } else {
      formData.value.recordType = HrmSalaryRecordType.FIXED;
      beforeTotal.value = 0;
      probationBeforeTotal.value = 0;
      resetDraftMaps(buildDefaultOptionValues(), buildDefaultOptionValues());
    }
    applySelectedTemplate(false);
  } finally {
    formLoading.value = false;
  }
}

/** 重置表单 */
function resetForm() {
  formData.value = createDefaultFormData();
  beforeTotal.value = 0;
  probationBeforeTotal.value = 0;
  selectedTemplateId.value = undefined;
  employeeDisabled.value = false;
  salaryDraftMap = new Map();
  probationDraftMap = new Map();
  formRef.value?.clearValidate();
}

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    await formRef.value?.validate();
    modalApi.lock();
    try {
      formLoading.value = true;
      await updateSalaryEmployeeInfo(formData.value);
      message.success($t('ui.actionMessage.updateSuccess'));
      await modalApi.close();
      emit('success');
    } finally {
      formLoading.value = false;
      modalApi.unlock();
    }
  },
  async onOpenChange(isOpen) {
    if (!isOpen) {
      resetForm();
      return;
    }
    const { employeeId, recordId } = (modalApi.getData() || {}) as any;
    dialogTitle.value = '定薪/调薪';
    resetForm();
    modalApi.setState({ title: dialogTitle.value });
    formLoading.value = true;
    optionGridApi.setLoading(true);
    try {
      await loadSimpleData();
      if (recordId) {
        dialogTitle.value = '编辑定薪调薪记录';
        modalApi.setState({ title: dialogTitle.value });
        employeeDisabled.value = true;
        selectedTemplateId.value = undefined;
        const record = await getSalaryChangeRecord(recordId);
        beforeTotal.value = record.beforeTotal || 0;
        probationBeforeTotal.value = record.probationBeforeTotal || 0;
        formData.value = {
          id: record.id,
          employeeId: record.employeeId || employeeId,
          recordType: record.recordType,
          changeReason: record.changeReason,
          effectTime: record.effectTime,
          remark: record.remark,
          salaryOptions: (record.salaryOptions || []).map((item) => ({
            ...item,
          })),
          probationSalaryOptions: (record.probationSalaryOptions || []).map(
            (item) => ({ ...item }),
          ),
        };
        resetDraftMaps(record.salaryOptions, record.probationSalaryOptions);
      } else if (employeeId) {
        formData.value.employeeId = employeeId;
        await loadSalaryEmployee();
      } else {
        selectDefaultTemplate();
        resetDraftMaps(buildDefaultOptionValues(), buildDefaultOptionValues());
        applySelectedTemplate(false);
      }
    } finally {
      formLoading.value = false;
      optionGridApi.setLoading(false);
    }
  },
});

watch(
  salaryOptionRows,
  (rows) => {
    optionGridApi.setGridOptions({ data: rows });
  },
  { immediate: true },
);
</script>

<template>
  <Modal :title="dialogTitle" class="w-[980px]">
    <Form
      ref="formRef"
      :model="formData"
      :rules="formRules"
      class="mx-4"
      label-width="104px"
    >
      <Row :gutter="20">
        <Col :span="6">
          <Form.Item label="员工" name="employeeId">
            <HrmEmployeeSelect
              v-model="formData.employeeId"
              :disabled="employeeDisabled || !!formData.id"
              class="w-full"
              placeholder="请选择员工"
              @change="loadSalaryEmployee"
            />
          </Form.Item>
        </Col>
        <Col :span="6">
          <Form.Item label="记录类型" name="recordType">
            <Radio.Group v-model:value="formData.recordType" disabled>
              <Radio :value="HrmSalaryRecordType.FIXED">定薪</Radio>
              <Radio :value="HrmSalaryRecordType.CHANGE">调薪</Radio>
            </Radio.Group>
          </Form.Item>
        </Col>
        <Col :span="6">
          <Form.Item label="调薪模板">
            <ChangeTemplateSelect
              v-model="selectedTemplateId"
              @change="applySelectedTemplate()"
            />
          </Form.Item>
        </Col>
        <Col v-if="showChangeFields" :span="6">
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

      <Row v-if="showChangeFields" :gutter="20">
        <Col :span="8">
          <Form.Item label="调整原因" name="changeReason">
            <Select
              v-model:value="formData.changeReason"
              :options="getIntDictOptions(DICT_TYPE.HRM_SALARY_CHANGE_REASON)"
              class="w-full"
              placeholder="请选择调整原因"
            />
          </Form.Item>
        </Col>
        <Col :span="8">
          <Form.Item label="调整前正式">
            <InputNumber
              :min="0"
              :precision="2"
              :value="beforeTotal"
              class="w-full"
              disabled
            />
          </Form.Item>
        </Col>
        <Col :span="8">
          <Form.Item label="调整前试用">
            <InputNumber
              :min="0"
              :precision="2"
              :value="probationBeforeTotal"
              class="w-full"
              disabled
            />
          </Form.Item>
        </Col>
      </Row>

      <Alert
        v-if="isPendingChange()"
        class="mb-4"
        message="该调整将在生效日期前保持待生效，当前薪资档案不会提前变化"
        show-icon
        type="warning"
      />

      <div class="mb-2 font-medium">薪资明细</div>
      <OptionGrid class="w-full">
        <template #probation="{ row }">
          <InputNumber
            v-model:value="row.probationOption.value"
            :min="0"
            :precision="2"
            class="w-full"
          />
        </template>
        <template #regular="{ row }">
          <InputNumber
            v-model:value="row.regularOption.value"
            :min="0"
            :precision="2"
            class="w-full"
          />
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
