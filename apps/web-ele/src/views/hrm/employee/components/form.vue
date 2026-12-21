<script lang="ts" setup>
import type { HrmEmployeeRespVO } from '#/api/hrm/employee';
import type { HrmRecruitCandidateEntryReqVO } from '#/api/hrm/recruit/candidate';

import { computed, ref, watch } from 'vue';

import { useVbenForm, useVbenModal } from '@vben/common-ui';
import {
  HRM_EMPLOYEE_NO_PROBATION_MONTHS,
  HRM_EMPLOYEE_NON_FORMAL_STATUSES,
  HrmEmployeeEntryStatus,
  HrmEmployeeStatus,
  HrmEmployeeType,
} from '@vben/constants';

import { ElMessage, ElTabPane, ElTabs } from 'element-plus';

import {
  confirmEmployeeEntry,
  createEmployee,
  getEmployee,
  rehireEmployee,
  updateEmployee,
} from '#/api/hrm/employee';
import { getEmployeeCreateFieldConfigList } from '#/api/hrm/employee/config';
import { convertRecruitCandidateToEmployee } from '#/api/hrm/recruit/candidate';
import { $t } from '#/locales';
import { UserDialogSelect } from '#/views/system/user/components';

import {
  createDefaultEmployeeFormData,
  useEmployeeEntryFormSchema,
  useEmployeePersonalFormSchema,
} from '../data';
import EmployeeSelect from './employee-select.vue';

defineOptions({ name: 'HrmEmployeeForm' });

const emit = defineEmits<{
  success: [];
}>();

const formType = ref('create');
const activeTab = ref('personal');
const createFieldVisibleMap = ref<Record<number, Set<string>>>({});
const leaderEmployeeId = ref<number>();
const userId = ref<number>();
const candidateId = ref<number>();
const employeeId = ref<number>();

const modalTitle = computed(() => {
  if (formType.value === 'confirm') {
    return '确认入职';
  }
  if (formType.value === 'rehire') {
    return '办理再入职';
  }
  if (formType.value === 'candidate') {
    return '候选人转员工';
  }
  if (formType.value === 'create') {
    return '新增员工';
  }
  return '编辑员工';
});

/** 是否显示该字段 */
function isFieldVisible(name: string) {
  if (formType.value === 'update') {
    return true;
  }
  const entryStatus =
    entryFormApi.form?.values?.entryStatus || HrmEmployeeEntryStatus.ACTIVE;
  const visibleFields = createFieldVisibleMap.value[entryStatus];
  return !visibleFields || visibleFields.has(name);
}

const personalSchema = computed(() =>
  useEmployeePersonalFormSchema(isFieldVisible),
);
const entrySchema = computed(() =>
  useEmployeeEntryFormSchema(isFieldVisible, formType.value),
);

const [Form, formApi] = useVbenForm({
  commonConfig: { labelWidth: 'auto', componentProps: { class: 'w-full' } },
  layout: 'horizontal',
  schema: [],
  showDefaultActions: false,
  wrapperClass: 'grid-cols-1 md:grid-cols-2',
});

const [EntryForm, entryFormApi] = useVbenForm({
  commonConfig: { labelWidth: 'auto', componentProps: { class: 'w-full' } },
  layout: 'horizontal',
  async handleValuesChange(values, fieldsChanged) {
    if (fieldsChanged.includes('type') && formType.value !== 'update') {
      await handleTypeChange(values as HrmEmployeeRespVO);
    }
  },
  schema: [],
  showDefaultActions: false,
  wrapperClass: 'grid-cols-1 md:grid-cols-2',
});

watch(personalSchema, (schema) => formApi.setState({ schema }), {
  immediate: true,
});

watch(entrySchema, (schema) => entryFormApi.setState({ schema }), {
  immediate: true,
});

/** 切换聘用形式时清理互斥字段 */
async function handleTypeChange(values: HrmEmployeeRespVO) {
  if (values.type === HrmEmployeeType.FORMAL) {
    if (values.probation === null || values.probation === undefined) {
      await entryFormApi.setFieldValue(
        'probation',
        HRM_EMPLOYEE_NO_PROBATION_MONTHS,
      );
    }
    if (
      values.status !== HrmEmployeeStatus.REGULAR &&
      values.status !== HrmEmployeeStatus.PROBATION
    ) {
      await entryFormApi.setFieldValue('status', undefined);
    }
    return;
  }
  await entryFormApi.setFieldValue('probation', undefined);
  await entryFormApi.setFieldValue('regularTime', undefined);
  if (
    !(HRM_EMPLOYEE_NON_FORMAL_STATUSES as readonly number[]).includes(
      values.status!,
    )
  ) {
    await entryFormApi.setFieldValue('status', HrmEmployeeStatus.INTERN);
  }
}

/** 加载新增员工的字段配置 */
async function loadCreateFieldConfig() {
  const [activeFields, pendingEntryFields] = await Promise.all([
    getEmployeeCreateFieldConfigList(HrmEmployeeEntryStatus.ACTIVE),
    getEmployeeCreateFieldConfigList(HrmEmployeeEntryStatus.PENDING_ENTRY),
  ]);
  createFieldVisibleMap.value = {
    [HrmEmployeeEntryStatus.ACTIVE]: new Set(
      activeFields.filter((f) => f.visible).map((f) => f.name),
    ),
    [HrmEmployeeEntryStatus.PENDING_ENTRY]: new Set(
      pendingEntryFields.filter((f) => f.visible).map((f) => f.name),
    ),
  };
}

/** 构建提交数据 */
function buildSubmitData(values: HrmEmployeeRespVO) {
  if (formType.value === 'update') {
    return values;
  }
  const entryStatus = values.entryStatus || HrmEmployeeEntryStatus.ACTIVE;
  const visibleFields = createFieldVisibleMap.value[entryStatus];
  if (!visibleFields) {
    return values;
  }
  const submitData: Partial<HrmEmployeeRespVO> = {};
  for (const [name, value] of Object.entries(values)) {
    if (visibleFields.has(name)) {
      submitData[name as keyof HrmEmployeeRespVO] = value as never;
    }
  }
  if (formType.value === 'confirm' || formType.value === 'rehire') {
    submitData.id = values.id;
  } else if (formType.value === 'candidate') {
    submitData.candidateId = candidateId.value ?? values.candidateId;
  }
  return submitData as HrmEmployeeRespVO;
}

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    const [personalValid, entryValid] = await Promise.all([
      formApi.validate(),
      entryFormApi.validate(),
    ]);
    if (!personalValid.valid || !entryValid.valid) {
      return;
    }
    modalApi.lock();
    try {
      const values = {
        ...(await formApi.getValues()),
        ...(await entryFormApi.getValues()),
        leaderEmployeeId: leaderEmployeeId.value,
        userId: userId.value,
        candidateId: candidateId.value,
        id: employeeId.value,
      } as HrmEmployeeRespVO;
      const submitData = buildSubmitData(values);
      if (formType.value === 'create') {
        await createEmployee(submitData);
        ElMessage.success($t('ui.actionMessage.createSuccess'));
      } else if (formType.value === 'candidate') {
        await convertRecruitCandidateToEmployee(
          submitData as HrmRecruitCandidateEntryReqVO,
        );
        ElMessage.success($t('ui.actionMessage.createSuccess'));
      } else if (formType.value === 'confirm') {
        await confirmEmployeeEntry(submitData);
        ElMessage.success('已确认入职');
      } else if (formType.value === 'rehire') {
        await rehireEmployee({ ...submitData, employeeId: values.id });
        ElMessage.success('再入职办理成功');
      } else {
        await updateEmployee(values);
        ElMessage.success($t('ui.actionMessage.updateSuccess'));
      }
      await modalApi.close();
      emit('success');
    } finally {
      modalApi.unlock();
    }
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      return;
    }
    const data = modalApi.getData() as {
      defaultData?: Partial<HrmEmployeeRespVO>;
      id?: number;
      type?: string;
    };
    formType.value = data?.type || 'create';
    activeTab.value = 'personal';
    modalApi.setState({ title: modalTitle.value });
    const defaults = createDefaultEmployeeFormData();
    await formApi.reset();
    await entryFormApi.reset();
    await formApi.setValues(defaults);
    await entryFormApi.setValues(defaults);
    leaderEmployeeId.value = undefined;
    userId.value = undefined;
    candidateId.value = undefined;
    employeeId.value = undefined;
    modalApi.lock();
    try {
      if (formType.value !== 'update') {
        await loadCreateFieldConfig();
      }
      if (data?.id) {
        const employee = await getEmployee(data.id);
        employeeId.value = employee.id ?? data.id;
        await formApi.setValues(employee);
        await entryFormApi.setValues(employee);
        leaderEmployeeId.value = employee.leaderEmployeeId;
        userId.value = employee.userId;
        candidateId.value = employee.candidateId;
        if (formType.value === 'confirm') {
          await entryFormApi.setFieldValue(
            'entryStatus',
            HrmEmployeeEntryStatus.ACTIVE,
          );
          if (!employee.entryTime || Number(employee.entryTime) > Date.now()) {
            const entryTime = Date.now();
            await entryFormApi.setFieldValue('entryTime', entryTime);
            await entryFormApi.setFieldValue('regularTime', undefined);
            await entryFormApi.setFieldValue('companyAgeStartTime', entryTime);
          }
        } else if (formType.value === 'rehire') {
          const entryTime = Date.now();
          await entryFormApi.setValues({
            entryStatus: HrmEmployeeEntryStatus.ACTIVE,
            entryTime,
            companyAgeStartTime: entryTime,
            regularTime: undefined,
            leaveTime: undefined,
            probation: HRM_EMPLOYEE_NO_PROBATION_MONTHS,
          });
        }
      } else if (data?.defaultData) {
        const merged = { ...defaults, ...data.defaultData };
        await formApi.setValues(merged);
        await entryFormApi.setValues(merged);
        leaderEmployeeId.value = data.defaultData.leaderEmployeeId;
        userId.value = data.defaultData.userId;
        candidateId.value = data.defaultData.candidateId;
      }
    } finally {
      modalApi.unlock();
    }
  },
});
</script>

<template>
  <Modal class="w-[1040px]">
    <ElTabs v-model="activeTab">
      <ElTabPane label="个人信息" name="personal">
        <Form class="mx-4 mt-2">
          <template #userId>
            <UserDialogSelect v-model="userId" placeholder="请选择后台用户" />
          </template>
        </Form>
      </ElTabPane>
      <ElTabPane label="入职信息" name="entry">
        <EntryForm class="mx-4 mt-2">
          <template #leaderEmployeeId>
            <EmployeeSelect
              v-model="leaderEmployeeId"
              placeholder="请选择直属上级"
            />
          </template>
        </EntryForm>
      </ElTabPane>
    </ElTabs>
  </Modal>
</template>
