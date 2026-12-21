<!-- 社保方案新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, TableColumnCtx } from 'element-plus';

import type {
  HrmInsuranceSchemeProjectSaveReqVO,
  HrmInsuranceSchemeSaveReqVO,
} from '#/api/hrm/insurance/scheme';

import { computed, reactive, ref } from 'vue';

import { confirm, useVbenModal } from '@vben/common-ui';
import {
  DICT_TYPE,
  HrmInsuranceProjectType,
  HrmInsuranceSchemeType,
} from '@vben/constants';
import { getDictLabel } from '@vben/hooks';

import {
  ElAlert,
  ElButton,
  ElCheckbox,
  ElDropdown,
  ElDropdownItem,
  ElDropdownMenu,
  ElForm,
  ElFormItem,
  ElInput,
  ElInputNumber,
  ElMessage,
  ElTable,
  ElTableColumn,
} from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import {
  createInsuranceScheme,
  getInsuranceScheme,
  updateInsuranceScheme,
} from '#/api/hrm/insurance/scheme';
import {
  getInsuranceStandardProjectList,
  getInsuranceStandardTypeList,
} from '#/api/hrm/insurance/standard';
import { $t } from '#/locales';
import {
  formatHrmInsuranceProjectName,
  formatHrmMoney,
} from '#/views/hrm/utils';

import { useInsuranceBaseFormSchema } from '../data';

defineOptions({ name: 'HrmInsuranceSchemeForm' });

const emit = defineEmits<{
  success: [];
}>();

const SOCIAL_PROJECT_TYPES = [
  HrmInsuranceProjectType.ENDOWMENT,
  HrmInsuranceProjectType.MEDICAL,
  HrmInsuranceProjectType.UNEMPLOYMENT,
  HrmInsuranceProjectType.EMPLOYMENT_INJURY,
  HrmInsuranceProjectType.MATERNITY,
  HrmInsuranceProjectType.SUPPLEMENTARY_MEDICAL,
  HrmInsuranceProjectType.SUPPLEMENTARY_ENDOWMENT,
  HrmInsuranceProjectType.DISABILITY,
];
const PROVIDENT_FUND_PROJECT_TYPES = [HrmInsuranceProjectType.PROVIDENT_FUND];

const formRef = ref<FormInstance>();
const standardLoading = ref(false);
const insuranceTypeList = ref<{ code: string; label: string; value: string }[]>(
  [],
);
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}参保方案`);
const formData = ref<HrmInsuranceSchemeSaveReqVO>(createDefaultFormData());
let syncingBaseForm = false;

const [BaseForm, baseFormApi] = useVbenForm({
  commonConfig: {
    componentProps: { class: 'w-full' },
    labelWidth: 118,
  },
  async handleValuesChange(values, changedFields) {
    if (syncingBaseForm) {
      return;
    }
    if (changedFields.includes('name')) {
      formData.value.name = values.name;
    }
    if (changedFields.includes('type')) {
      formData.value.type = values.type;
    }
    if (changedFields.includes('areaId')) {
      formData.value.areaId = values.areaId;
      await handleAreaChange(values.areaId);
      await baseFormApi.updateSchema([
        {
          componentProps: { options: insuranceTypeList.value },
          fieldName: 'householdType',
        },
      ]);
      await baseFormApi.setFieldValue('householdType', '');
    }
    if (changedFields.includes('householdType')) {
      formData.value.householdType = values.householdType || '';
      await handleHouseTypeChange();
    }
  },
  layout: 'horizontal',
  schema: useInsuranceBaseFormSchema(),
  showDefaultActions: false,
  wrapperClass: 'grid-cols-3',
});

const formRules = reactive({
  projectList: [{ validator: validateProjectList, trigger: 'change' }],
});

const projectSections = computed(() => [
  {
    key: 'social' as const,
    label: '社保',
    projects:
      formData.value.projectList?.filter((project) =>
        isSocialProject(project.type),
      ) || [],
    options: getProjectOptions(SOCIAL_PROJECT_TYPES),
    customType: HrmInsuranceProjectType.CUSTOM_SOCIAL_SECURITY,
  },
  {
    key: 'providentFund' as const,
    label: '公积金',
    projects:
      formData.value.projectList?.filter((project) =>
        isProvidentFundProject(project.type),
      ) || [],
    options: getProjectOptions(PROVIDENT_FUND_PROJECT_TYPES),
    customType: HrmInsuranceProjectType.CUSTOM_PROVIDENT_FUND,
  },
]);

/** 创建参保项目 */
function createProject(type: number): HrmInsuranceSchemeProjectSaveReqVO {
  return {
    type,
    name: isCustomProject(type) ? '' : getProjectTypeName(type),
    baseAmount: 0,
    corporateRate: 0,
    personalRate: 0,
    corporateAmount: 0,
    personalAmount: 0,
  };
}

/** 创建参保方案默认表单数据 */
function createDefaultFormData(): HrmInsuranceSchemeSaveReqVO {
  return {
    name: '',
    householdType: '',
    type: HrmInsuranceSchemeType.PROPORTION,
    projectList: [
      HrmInsuranceProjectType.ENDOWMENT,
      HrmInsuranceProjectType.MEDICAL,
      HrmInsuranceProjectType.UNEMPLOYMENT,
      HrmInsuranceProjectType.EMPLOYMENT_INJURY,
      HrmInsuranceProjectType.MATERNITY,
      HrmInsuranceProjectType.PROVIDENT_FUND,
    ].map((type) => createProject(type)),
  };
}

/** 获取参保项目类型名称 */
function getProjectTypeName(type?: number) {
  return getDictLabel(DICT_TYPE.HRM_INSURANCE_PROJECT_TYPE, type) || '';
}

/** 是否为自定义项目 */
function isCustomProject(type?: number) {
  return (
    type === HrmInsuranceProjectType.CUSTOM_SOCIAL_SECURITY ||
    type === HrmInsuranceProjectType.CUSTOM_PROVIDENT_FUND
  );
}

/** 是否为社保项目 */
function isSocialProject(type?: number) {
  return type !== undefined && type < HrmInsuranceProjectType.PROVIDENT_FUND;
}

/** 是否为公积金项目 */
function isProvidentFundProject(type?: number) {
  return type !== undefined && type >= HrmInsuranceProjectType.PROVIDENT_FUND;
}

/** 获取参保项目选项 */
function getProjectOptions(types: number[]) {
  return types.map((type) => ({
    label: getProjectTypeName(type),
    value: type,
  }));
}

/** 该项目类型是否已添加 */
function isProjectTypeUsed(type: number) {
  return (
    formData.value.projectList?.some((project) => project.type === type) ||
    false
  );
}

/** 添加参保项目 */
function addProject(type: number) {
  formData.value.projectList = [
    ...(formData.value.projectList || []),
    createProject(type),
  ];
}

/** 删除参保项目 */
function removeProject(project: HrmInsuranceSchemeProjectSaveReqVO) {
  formData.value.projectList = (formData.value.projectList || []).filter(
    (item) => item !== project,
  );
}

/** 勾选或取消参保项目 */
function handleProjectChecked(checked: boolean, type: number) {
  const project = formData.value.projectList?.find(
    (item) => item.type === type,
  );
  if (checked) {
    if (!project) {
      addProject(type);
    }
    return;
  }
  if (project) {
    removeProject(project);
  }
}

/** 添加自定义项目 */
function addCustomProject(type: number) {
  addProject(type);
}

/** 加载参保城市的户籍类型 */
async function getInsuranceTypeList(areaId: number) {
  standardLoading.value = true;
  try {
    const data = await getInsuranceStandardTypeList(areaId);
    if (formData.value.areaId !== areaId) {
      return;
    }
    insuranceTypeList.value = data.map((item) => ({
      code: item.code,
      label: item.name,
      value: item.code,
    }));
    const selectedType = data.find(
      (item) =>
        item.name === formData.value.householdType &&
        item.code !== formData.value.householdType,
    );
    if (selectedType) {
      formData.value.householdType = selectedType.code;
    }
  } finally {
    standardLoading.value = false;
  }
}

/** 切换参保城市 */
async function handleAreaChange(areaId?: number) {
  formData.value.householdType = '';
  insuranceTypeList.value = [];
  resetStandardProjectValues();
  if (areaId) {
    await getInsuranceTypeList(areaId);
  }
}

/** 按户籍类型加载标准参保项目 */
async function handleHouseTypeChange(typeCode?: string) {
  const areaId = formData.value.areaId;
  if (!areaId || !typeCode) {
    return;
  }
  standardLoading.value = true;
  try {
    const projects = await getInsuranceStandardProjectList({
      areaId,
      typeCode,
    });
    if (
      formData.value.areaId !== areaId ||
      formData.value.householdType !== typeCode
    ) {
      return;
    }
    const customProjects =
      formData.value.projectList?.filter((project) =>
        isCustomProject(project.type),
      ) || [];
    formData.value.projectList = [
      ...projects.map((project) => ({
        ...project,
        id: undefined,
        schemeId: undefined,
        name: getProjectTypeName(project.type),
      })),
      ...customProjects,
    ];
  } finally {
    standardLoading.value = false;
  }
}

/** 重置标准项目的基数和比例 */
function resetStandardProjectValues() {
  formData.value.projectList?.forEach((project) => {
    if (isCustomProject(project.type)) {
      return;
    }
    project.baseAmount = 0;
    project.corporateRate = 0;
    project.personalRate = 0;
    project.corporateAmount = 0;
    project.personalAmount = 0;
  });
}

/** 校验参保项目 */
function validateProjectList(
  _rule: unknown,
  value: HrmInsuranceSchemeProjectSaveReqVO[],
) {
  if (!value?.some((project) => isSocialProject(project.type))) {
    return Promise.reject(new Error('请至少添加一个社保项目'));
  }
  if (value.some((project) => !project.name?.trim())) {
    return Promise.reject(new Error('参保项目名称不能为空'));
  }
  return Promise.resolve();
}

/** 计算项目缴纳金额 */
function calculateAmount(
  project: HrmInsuranceSchemeProjectSaveReqVO,
  type: 'corporate' | 'personal',
) {
  const proportion =
    type === 'corporate' ? project.corporateRate : project.personalRate;
  return Number(project.baseAmount || 0) * Number(proportion || 0) * 0.01;
}

/** 计算参保项目合计行 */
function getProjectSummaries(param: {
  columns: TableColumnCtx<HrmInsuranceSchemeProjectSaveReqVO>[];
  data: HrmInsuranceSchemeProjectSaveReqVO[];
}) {
  return param.columns.map((column, index) => {
    if (index === 0) {
      return '总计';
    }
    if (
      !['corporateAmount', 'personalAmount'].includes(String(column.property))
    ) {
      return '';
    }
    const type =
      column.property === 'corporateAmount' ? 'corporate' : 'personal';
    return formatHrmMoney(
      param.data.reduce(
        (total, project) =>
          total +
          (formData.value.type === HrmInsuranceSchemeType.PROPORTION
            ? calculateAmount(project, type)
            : Number(
                project[
                  column.property as keyof HrmInsuranceSchemeProjectSaveReqVO
                ] || 0,
              )),
        0,
      ),
    );
  });
}

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    const { valid } = await baseFormApi.validate();
    if (!valid) {
      return;
    }
    const formValid = await formRef.value?.validate(() => undefined);
    if (!formValid) {
      return;
    }
    if (formData.value.id) {
      try {
        await confirm('编辑参保方案后，不会变更现有参保信息，确定提交吗？');
      } catch {
        return;
      }
    }
    modalApi.lock();
    try {
      await (formData.value.id
        ? updateInsuranceScheme(formData.value)
        : createInsuranceScheme(formData.value));
      ElMessage.success($t('ui.actionMessage.operationSuccess'));
      await modalApi.close();
      emit('success');
    } finally {
      modalApi.unlock();
    }
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      formData.value = createDefaultFormData();
      insuranceTypeList.value = [];
      await baseFormApi.resetForm();
      return;
    }
    const data = modalApi.getData() as { id?: number };
    formData.value = { ...createDefaultFormData(), id: data?.id };
    if (data?.id) {
      try {
        formData.value = await getInsuranceScheme(data.id);
        if (formData.value.areaId) {
          await getInsuranceTypeList(formData.value.areaId);
        }
      } catch (error) {
        await modalApi.close();
        throw error;
      }
    }
    await baseFormApi.setState({
      schema: useInsuranceBaseFormSchema(insuranceTypeList.value),
    });
    syncingBaseForm = true;
    try {
      await baseFormApi.setValues({
        areaId: formData.value.areaId,
        householdType: formData.value.householdType,
        name: formData.value.name,
        type: formData.value.type,
      });
    } finally {
      syncingBaseForm = false;
    }
  },
});
</script>

<template>
  <Modal :title="title" class="w-[1120px]">
    <ElForm
      ref="formRef"
      :model="formData"
      :rules="formRules"
      class="mx-4"
      label-width="118px"
    >
      <BaseForm />
      <ElAlert
        :closable="false"
        class="mb-4"
        show-icon
        title="比例模式：公司或个人缴纳金额 = 参保基数 × 对应比例；金额模式直接填写公司和个人缴纳金额。"
        type="info"
      />
      <ElFormItem label-width="0" prop="projectList">
        <div
          v-for="section in projectSections"
          :key="section.key"
          :class="section.key === 'social' ? '' : 'mt-5'"
          class="w-full"
        >
          <div class="mb-3 flex items-center justify-between">
            <div class="flex items-center text-base font-semibold">
              <span class="bg-primary mr-2.5 h-[18px] w-1 rounded-sm"></span>
              {{ section.label }}
            </div>
            <ElDropdown :hide-on-click="false" trigger="click">
              <ElButton>+ 添加项目</ElButton>
              <template #dropdown>
                <ElDropdownMenu>
                  <ElDropdownItem
                    v-for="option in section.options"
                    :key="option.value"
                    @click.stop
                  >
                    <ElCheckbox
                      :model-value="isProjectTypeUsed(option.value)"
                      @change="
                        (checked) =>
                          handleProjectChecked(Boolean(checked), option.value)
                      "
                    >
                      {{ option.label }}
                    </ElCheckbox>
                  </ElDropdownItem>
                  <ElDropdownItem
                    divided
                    @click="addCustomProject(section.customType)"
                  >
                    + 其他
                  </ElDropdownItem>
                </ElDropdownMenu>
              </template>
            </ElDropdown>
          </div>
          <ElTable
            :data="section.projects"
            border
            show-summary
            size="small"
            :summary-method="getProjectSummaries"
          >
            <ElTableColumn label="项目名称" min-width="150" prop="name">
              <template #default="{ row }">
                <ElInput
                  v-if="isCustomProject(row.type)"
                  v-model="row.name"
                  maxlength="64"
                  placeholder="请输入项目名称"
                />
                <span v-else>{{ formatHrmInsuranceProjectName(row) }}</span>
              </template>
            </ElTableColumn>
            <ElTableColumn label="默认基数" prop="baseAmount" width="140">
              <template #default="{ row }">
                <ElInputNumber
                  v-model="row.baseAmount"
                  :controls="false"
                  :min="0"
                  :precision="2"
                  class="!w-full"
                />
              </template>
            </ElTableColumn>
            <ElTableColumn
              v-if="formData.type === HrmInsuranceSchemeType.PROPORTION"
              label="公司缴纳比例"
              prop="corporateRate"
              width="140"
            >
              <template #default="{ row }">
                <ElInputNumber
                  v-model="row.corporateRate"
                  :controls="false"
                  :max="100"
                  :min="0"
                  :precision="2"
                  class="!w-full"
                />
              </template>
            </ElTableColumn>
            <ElTableColumn
              v-if="formData.type === HrmInsuranceSchemeType.PROPORTION"
              label="个人缴纳比例"
              prop="personalRate"
              width="140"
            >
              <template #default="{ row }">
                <ElInputNumber
                  v-model="row.personalRate"
                  :controls="false"
                  :max="100"
                  :min="0"
                  :precision="2"
                  class="!w-full"
                />
              </template>
            </ElTableColumn>
            <ElTableColumn label="公司金额" prop="corporateAmount" width="140">
              <template #default="{ row }">
                <ElInputNumber
                  v-if="formData.type === HrmInsuranceSchemeType.AMOUNT"
                  v-model="row.corporateAmount"
                  :controls="false"
                  :min="0"
                  :precision="2"
                  class="!w-full"
                />
                <span v-else>
                  {{ formatHrmMoney(calculateAmount(row, 'corporate')) }}
                </span>
              </template>
            </ElTableColumn>
            <ElTableColumn label="个人金额" prop="personalAmount" width="140">
              <template #default="{ row }">
                <ElInputNumber
                  v-if="formData.type === HrmInsuranceSchemeType.AMOUNT"
                  v-model="row.personalAmount"
                  :controls="false"
                  :min="0"
                  :precision="2"
                  class="!w-full"
                />
                <span v-else>
                  {{ formatHrmMoney(calculateAmount(row, 'personal')) }}
                </span>
              </template>
            </ElTableColumn>
            <ElTableColumn align="center" label="操作" width="80">
              <template #default="{ row }">
                <ElButton link type="danger" @click="removeProject(row)">
                  删除
                </ElButton>
              </template>
            </ElTableColumn>
          </ElTable>
        </div>
      </ElFormItem>
    </ElForm>
  </Modal>
</template>
