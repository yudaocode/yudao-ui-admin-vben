<!-- 社保方案新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, Rule, TableColumnsType } from 'antdv-next';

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
  Alert,
  Button,
  Checkbox,
  Dropdown,
  Form,
  FormItem,
  Input,
  InputNumber,
  Menu,
  message,
  SpaceAddon,
  SpaceCompact,
  Table,
} from 'antdv-next';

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

const formRules = reactive<Record<string, Rule[]>>({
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
const projectColumns = computed<
  TableColumnsType<HrmInsuranceSchemeProjectSaveReqVO>
>(() => {
  const columns: TableColumnsType<HrmInsuranceSchemeProjectSaveReqVO> = [
    { title: '项目名称', key: 'name', minWidth: 150 },
    { title: '默认基数', key: 'baseAmount', width: 140 },
  ];
  if (formData.value.type === HrmInsuranceSchemeType.PROPORTION) {
    columns.push(
      { title: '公司缴纳比例', key: 'corporateRate', width: 140 },
      { title: '个人缴纳比例', key: 'personalRate', width: 140 },
    );
  }
  columns.push(
    { title: '公司金额', key: 'corporateAmount', width: 140 },
    { title: '个人金额', key: 'personalAmount', width: 140 },
    { title: '操作', key: 'actions', align: 'center', width: 80 },
  );
  return columns;
});
const corporateAmountColumnIndex = computed(() =>
  formData.value.type === HrmInsuranceSchemeType.PROPORTION ? 4 : 2,
);
const personalAmountColumnIndex = computed(() =>
  formData.value.type === HrmInsuranceSchemeType.PROPORTION ? 5 : 3,
);
const actionsColumnIndex = computed(() =>
  formData.value.type === HrmInsuranceSchemeType.PROPORTION ? 6 : 4,
);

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
async function handleHouseTypeChange() {
  const areaId = formData.value.areaId;
  const typeCode = formData.value.householdType;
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

/** 计算分组合计金额 */
function getSectionSummary(
  projects: HrmInsuranceSchemeProjectSaveReqVO[],
  column: 'corporateAmount' | 'personalAmount',
) {
  const type = column === 'corporateAmount' ? 'corporate' : 'personal';
  return formatHrmMoney(
    projects.reduce(
      (total, project) =>
        total +
        (formData.value.type === HrmInsuranceSchemeType.PROPORTION
          ? calculateAmount(project, type)
          : Number(project[column] || 0)),
      0,
    ),
  );
}

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    const { valid } = await baseFormApi.validate();
    if (!valid) {
      return;
    }
    await formRef.value?.validate();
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
      message.success($t('ui.actionMessage.operationSuccess'));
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
    <Form
      ref="formRef"
      :model="formData"
      :rules="formRules"
      class="mx-4"
      label-width="118px"
    >
      <BaseForm />
      <Alert
        class="mb-4"
        title="比例模式：公司或个人缴纳金额 = 参保基数 × 对应比例；金额模式直接填写公司和个人缴纳金额。"
        show-icon
        type="info"
      />

      <FormItem name="projectList" label-width="0">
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
            <Dropdown :trigger="['click']">
              <Button>
                <span class="mr-1">+</span>
                添加项目
              </Button>
              <template #popupRender>
                <Menu>
                  <Menu.Item
                    v-for="option in section.options"
                    :key="option.value"
                    @click.stop
                  >
                    <Checkbox
                      :checked="isProjectTypeUsed(option.value)"
                      @change="
                        (event) =>
                          handleProjectChecked(
                            event.target.checked,
                            option.value,
                          )
                      "
                    >
                      {{ option.label }}
                    </Checkbox>
                  </Menu.Item>
                  <Menu.Divider />
                  <Menu.Item @click="addCustomProject(section.customType)">
                    + 其他
                  </Menu.Item>
                </Menu>
              </template>
            </Dropdown>
          </div>
          <Table
            :columns="projectColumns"
            :data-source="section.projects"
            :pagination="false"
            bordered
            size="small"
          >
            <template #bodyCell="{ column, record }">
              <template v-if="column.key === 'name'">
                <Input
                  v-if="isCustomProject(record.type)"
                  v-model:value="record.name"
                  :maxlength="64"
                  placeholder="请输入项目名称"
                />
                <span v-else>{{ formatHrmInsuranceProjectName(record) }}</span>
              </template>
              <template v-else-if="column.key === 'baseAmount'">
                <InputNumber
                  v-model:value="record.baseAmount"
                  :controls="false"
                  :min="0"
                  :precision="2"
                  class="w-full"
                />
              </template>
              <template v-else-if="column.key === 'corporateRate'">
                <SpaceCompact block>
                  <InputNumber
                    v-model:value="record.corporateRate"
                    :controls="false"
                    :max="100"
                    :min="0"
                    :precision="2"
                    class="min-w-0 flex-1"
                  />
                  <SpaceAddon>%</SpaceAddon>
                </SpaceCompact>
              </template>
              <template v-else-if="column.key === 'personalRate'">
                <SpaceCompact block>
                  <InputNumber
                    v-model:value="record.personalRate"
                    :controls="false"
                    :max="100"
                    :min="0"
                    :precision="2"
                    class="min-w-0 flex-1"
                  />
                  <SpaceAddon>%</SpaceAddon>
                </SpaceCompact>
              </template>
              <template v-else-if="column.key === 'corporateAmount'">
                <InputNumber
                  v-if="formData.type === HrmInsuranceSchemeType.AMOUNT"
                  v-model:value="record.corporateAmount"
                  :controls="false"
                  :min="0"
                  :precision="2"
                  class="w-full"
                />
                <span v-else>
                  {{ formatHrmMoney(calculateAmount(record, 'corporate')) }}
                </span>
              </template>
              <template v-else-if="column.key === 'personalAmount'">
                <InputNumber
                  v-if="formData.type === HrmInsuranceSchemeType.AMOUNT"
                  v-model:value="record.personalAmount"
                  :controls="false"
                  :min="0"
                  :precision="2"
                  class="w-full"
                />
                <span v-else>
                  {{ formatHrmMoney(calculateAmount(record, 'personal')) }}
                </span>
              </template>
              <template v-else-if="column.key === 'actions'">
                <Button danger type="link" @click="removeProject(record)">
                  删除
                </Button>
              </template>
            </template>
            <template #summary>
              <Table.Summary fixed>
                <Table.Summary.Row>
                  <Table.Summary.Cell index="0">总计</Table.Summary.Cell>
                  <Table.Summary.Cell index="1" />
                  <Table.Summary.Cell
                    v-if="formData.type === HrmInsuranceSchemeType.PROPORTION"
                    index="2"
                  />
                  <Table.Summary.Cell
                    v-if="formData.type === HrmInsuranceSchemeType.PROPORTION"
                    index="3"
                  />
                  <Table.Summary.Cell :index="corporateAmountColumnIndex">
                    {{ getSectionSummary(section.projects, 'corporateAmount') }}
                  </Table.Summary.Cell>
                  <Table.Summary.Cell :index="personalAmountColumnIndex">
                    {{ getSectionSummary(section.projects, 'personalAmount') }}
                  </Table.Summary.Cell>
                  <Table.Summary.Cell :index="actionsColumnIndex" />
                </Table.Summary.Row>
              </Table.Summary>
            </template>
          </Table>
        </div>
      </FormItem>
    </Form>
  </Modal>
</template>
