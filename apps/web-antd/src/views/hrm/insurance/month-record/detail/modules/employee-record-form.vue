<script lang="ts" setup>
import type {
  HrmInsuranceMonthEmployeeProjectRespVO,
  HrmInsuranceMonthEmployeeProjectUpdateReqVO,
  HrmInsuranceMonthEmployeeRecordRespVO,
} from '#/api/hrm/insurance/month-record/employee';
import type { HrmInsuranceSchemeRespVO } from '#/api/hrm/insurance/scheme';

import { computed, ref } from 'vue';

import { useVbenForm, useVbenModal } from '@vben/common-ui';
import { HrmInsuranceSchemeType } from '@vben/constants';

import { message } from 'ant-design-vue';

import {
  getInsuranceMonthEmployeeRecord,
  updateInsuranceMonthEmployeeRecord,
} from '#/api/hrm/insurance/month-record/employee';
import { getInsuranceScheme } from '#/api/hrm/insurance/scheme';

import { useEmployeeRecordFormSchema } from '../data';
import ProjectGrid from './project-grid.vue';

defineOptions({ name: 'HrmInsuranceEmployeeRecordForm' });

const emit = defineEmits<{
  success: [];
}>();

const formData = ref<HrmInsuranceMonthEmployeeRecordRespVO>({
  socialSecurityProjectList: [],
  providentFundProjectList: [],
});
const projectList = ref<HrmInsuranceMonthEmployeeProjectRespVO[]>([]);

const isProportionScheme = computed(
  () => formData.value.schemeType === HrmInsuranceSchemeType.PROPORTION,
);

const [Form, formApi] = useVbenForm({
  commonConfig: {
    labelWidth: 86,
    componentProps: { class: 'w-full' },
  },
  layout: 'horizontal',
  schema: useEmployeeRecordFormSchema(handleSchemeChange),
  showDefaultActions: false,
});

/** 构建参保项目更新列表 */
function buildProjectUpdateList(): HrmInsuranceMonthEmployeeProjectUpdateReqVO[] {
  return projectList.value.map((project) => ({
    schemeProjectId: project.schemeProjectId!,
    ...(isProportionScheme.value
      ? { baseAmount: project.baseAmount }
      : {
          corporateAmount: project.corporateAmount,
          personalAmount: project.personalAmount,
        }),
  }));
}

/** 切换参保方案 */
async function handleSchemeChange(scheme?: HrmInsuranceSchemeRespVO) {
  formData.value.schemeId = scheme?.id;
  if (!scheme?.id) {
    projectList.value = [];
    return;
  }
  const detail = await getInsuranceScheme(scheme.id);
  formData.value.schemeType = detail.type;
  projectList.value = (detail.projectList || []).map((project) => ({
    ...project,
    schemeProjectId: project.id,
  }));
}

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    const { valid } = await formApi.validate();
    if (!valid || !formData.value.id) {
      return;
    }
    modalApi.lock();
    try {
      const values = await formApi.getValues();
      if (!values.schemeId) {
        return;
      }
      await updateInsuranceMonthEmployeeRecord({
        id: formData.value.id,
        schemeId: values.schemeId as number,
        projects: buildProjectUpdateList(),
      });
      message.success('修改成功');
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
    const row = modalApi.getData() as HrmInsuranceMonthEmployeeRecordRespVO;
    if (!row?.id) {
      return;
    }
    modalApi.lock();
    try {
      const detail = await getInsuranceMonthEmployeeRecord(row.id);
      if (!detail) {
        message.warning('记录不存在或已删除');
        await modalApi.close();
        return;
      }
      formData.value = { ...detail };
      projectList.value = [
        ...(detail.socialSecurityProjectList || []),
        ...(detail.providentFundProjectList || []),
      ].map((project) => ({ ...project }));
      await formApi.reset();
      await formApi.setValues({
        employeeDisplay: `${detail.employeeName || ''}${detail.jobNumber ? ` / ${detail.jobNumber}` : ''}`,
        schemeId: detail.schemeId,
        status: detail.status,
      });
      modalApi.setState({ title: '调整参保方案' });
    } finally {
      modalApi.unlock();
    }
  },
});
</script>

<template>
  <Modal class="w-[960px]">
    <Form class="mx-4" />
    <ProjectGrid
      class="mx-4 mb-4"
      :rows="projectList"
      :scheme-type="formData.schemeType"
    />
  </Modal>
</template>
