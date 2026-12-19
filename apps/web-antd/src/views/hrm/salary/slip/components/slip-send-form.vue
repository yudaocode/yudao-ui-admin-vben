<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type {
  HrmSalarySlipSendEmployeeRespVO,
  HrmSalarySlipSendReqVO,
} from '#/api/hrm/salary/slip/send-record';
import type { HrmSalarySlipTemplateRespVO } from '#/api/hrm/salary/slip/template';

import { computed, ref } from 'vue';

import { confirm, prompt, useVbenModal } from '@vben/common-ui';
import { HrmSalaryOptionCategoryCode } from '@vben/constants';
import { handleTree } from '@vben/utils';

import {
  Button,
  Empty,
  message,
  Select,
  Spin,
  Steps,
  Switch,
} from 'ant-design-vue';

import { useVbenForm } from '#/adapter/form';
import { useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  getSalarySlipSendEmployeePage,
  sendSalarySlip,
} from '#/api/hrm/salary/slip/send-record';
import {
  createSalarySlipTemplate,
  deleteSalarySlipTemplate,
  getSalarySlipTemplateList,
} from '#/api/hrm/salary/slip/template';
import { getSimpleDeptList } from '#/api/system/dept';

import { useSendEmployeeGridColumns } from '../send-record/data';
import TemplateForm from './template-form.vue';
import TemplateOptionEditor from './template-option-editor.vue';

type EmployeeQueryParams = Pick<
  HrmSalarySlipSendReqVO,
  'deptId' | 'search' | 'sent'
>;

defineOptions({ name: 'HrmSalarySlipSendForm' });

const emit = defineEmits<{
  success: [];
}>();

const currentStep = ref(0);
const sendLoading = ref(false);
const templateLoading = ref(false);
const employeeLoaded = ref(false);
const employeeTotal = ref(0);
let employeeQueryParams: EmployeeQueryParams = {}; // 最近一次成功查询的条件，翻页沿用
const employeeQueryApplied = ref<EmployeeQueryParams>(); // 当前列表的查询条件，全部发放按它提交，与列表范围一致
const employeeQueryDraft = ref<EmployeeQueryParams>({}); // 筛选表单的当前条件，含尚未搜索的修改
const monthRecordId = ref<number>();
const selectedEmployeeIdSet = ref<Set<number>>(new Set());
const templateList = ref<HrmSalarySlipTemplateRespVO[]>([]);
const selectedTemplateId = ref<number>();
const sendTemplate = ref<HrmSalarySlipTemplateRespVO>();
const templateEditorRef = ref<InstanceType<typeof TemplateOptionEditor>>();

const [TemplateFormModal, templateFormModalApi] = useVbenModal({
  connectedComponent: TemplateForm,
  destroyOnClose: true,
});

const selectedEmployeeIds = computed(() => [...selectedEmployeeIdSet.value]);
const canSendAll = computed(() => {
  const applied = employeeQueryApplied.value;
  const draft = employeeQueryDraft.value;
  return (
    !!applied &&
    employeeTotal.value > 0 &&
    applied.deptId === draft.deptId &&
    applied.search === draft.search &&
    applied.sent === draft.sent
  );
}); // 筛选条件已搜索且查询成功时，才允许全部发放
const selectedTemplate = computed(() =>
  templateList.value.find(
    (template) => template.id === selectedTemplateId.value,
  ),
);

const [SearchForm, searchFormApi] = useVbenForm({
  commonConfig: {
    labelWidth: 80,
  },
  layout: 'horizontal',
  schema: [
    {
      fieldName: 'search',
      label: '员工筛选',
      component: 'Input',
      componentProps: {
        allowClear: true,
        class: 'w-[220px] max-w-full',
        placeholder: '请输入员工姓名',
      },
    },
    {
      fieldName: 'deptId',
      label: '部门',
      component: 'ApiTreeSelect',
      componentProps: {
        allowClear: true,
        api: async () => handleTree(await getSimpleDeptList()),
        class: 'w-[220px] max-w-full',
        fieldNames: { label: 'name', value: 'id', children: 'children' },
        placeholder: '请选择部门',
        treeDefaultExpandAll: true,
      },
    },
    {
      fieldName: 'sent',
      label: '发送状态',
      component: 'Select',
      defaultValue: false,
      componentProps: {
        allowClear: true,
        class: 'w-[150px] max-w-full',
        options: [
          { label: '未发送', value: false },
          { label: '已发送', value: true },
        ],
        placeholder: '发送状态',
      },
    },
  ],
  handleValuesChange(_values, _fieldsChanged, getFormattedValues) {
    employeeQueryDraft.value = toEmployeeQueryParams(getFormattedValues());
  },
  showDefaultActions: false,
});

/** 转换员工查询参数 */
function toEmployeeQueryParams(
  values: Record<string, any>,
): EmployeeQueryParams {
  return { deptId: values.deptId, search: values.search, sent: values.sent };
}

/** 处理员工勾选 */
function handleSelectionChange() {
  const records = [
    ...(employeeGridApi.grid.getCheckboxReserveRecords?.() || []),
    ...(employeeGridApi.grid.getCheckboxRecords?.() || []),
  ] as HrmSalarySlipSendEmployeeRespVO[];
  selectedEmployeeIdSet.value = new Set(
    records.map((record) => record.employeeId),
  );
}

const [EmployeeGrid, employeeGridApi] = useVbenVxeGrid({
  gridOptions: {
    border: true,
    checkboxConfig: { highlight: true, reserve: true },
    columns: useSendEmployeeGridColumns(),
    height: 380,
    proxyConfig: {
      autoLoad: false,
      ajax: {
        query: async (
          { page },
          { employeeQuery }: { employeeQuery?: EmployeeQueryParams },
        ) => {
          if (!monthRecordId.value) {
            return {
              list: [],
              total: 0,
            };
          }
          const queryParams = employeeQuery ?? employeeQueryParams;
          employeeQueryApplied.value = undefined;
          const data = await getSalarySlipSendEmployeePage({
            ...queryParams,
            monthRecordId: monthRecordId.value,
            pageNo: employeeQuery ? 1 : page.currentPage,
            pageSize: page.pageSize,
          });
          if (employeeQuery) {
            // 查询成功后同步分页器
            const pager = employeeGridApi.grid.getProxyInfo()?.pager;
            if (pager) {
              pager.currentPage = 1;
            }
          }
          employeeLoaded.value = true;
          employeeTotal.value = data.total;
          employeeQueryParams = queryParams;
          employeeQueryApplied.value = queryParams;
          return data;
        },
      },
    },
    rowConfig: { keyField: 'employeeId', isHover: true },
    toolbarConfig: { enabled: false },
  } as VxeTableGridOptions<HrmSalarySlipSendEmployeeRespVO>,
  gridEvents: {
    checkboxAll: handleSelectionChange,
    checkboxChange: handleSelectionChange,
  },
});

const [Modal, modalApi] = useVbenModal({
  footer: false,
  async onOpenChange(isOpen) {
    if (!isOpen) {
      currentStep.value = 0;
      monthRecordId.value = undefined;
      employeeTotal.value = 0;
      employeeLoaded.value = false;
      selectedEmployeeIdSet.value = new Set();
      selectedTemplateId.value = undefined;
      sendTemplate.value = undefined;
      return;
    }
    const recordId = modalApi.getData() as number | undefined;
    if (!recordId) {
      return;
    }
    monthRecordId.value = recordId;
    currentStep.value = 0;
    selectedTemplateId.value = undefined;
    sendTemplate.value = undefined;
    employeeLoaded.value = false;
    employeeTotal.value = 0;
    selectedEmployeeIdSet.value = new Set();
    await loadTemplates();
  },
  title: '发送工资条',
});

/** 加载工资条模板 */
async function loadTemplates(preferredId?: number) {
  templateLoading.value = true;
  try {
    const currentTemplateId = preferredId || selectedTemplateId.value;
    templateList.value = await getSalarySlipTemplateList();
    selectedTemplateId.value =
      templateList.value.find((template) => template.id === currentTemplateId)
        ?.id ||
      templateList.value.find((template) => template.defaultStatus)?.id ||
      templateList.value[0]?.id;
    handleTemplateChange();
  } finally {
    templateLoading.value = false;
  }
}

/** 切换工资条模板 */
function handleTemplateChange() {
  const id = selectedTemplateId.value;
  const template = templateList.value.find((item) => item.id === id);
  sendTemplate.value = template
    ? {
        ...template,
        options: (template.options || []).map((item) => ({
          ...item,
          parentCode:
            item.parentCode === HrmSalaryOptionCategoryCode.ROOT
              ? undefined
              : item.parentCode,
        })),
      }
    : undefined;
}

/** 下一步 */
async function handleNextStep() {
  if (!sendTemplate.value) {
    message.warning('请先选择或新增工资条模板');
    return;
  }
  const validateMessage = templateEditorRef.value?.validate();
  if (validateMessage) {
    message.warning(validateMessage);
    return;
  }
  currentStep.value = 1;
  if (!employeeLoaded.value) {
    await loadEmployees();
  }
}

/** 查询员工列表 */
async function loadEmployees() {
  if (!monthRecordId.value) {
    return;
  }
  const employeeQuery = toEmployeeQueryParams(await searchFormApi.getValues());
  employeeQueryDraft.value = { ...employeeQuery };
  // 查询中 VXE 会跳过本次请求，条件随参数传入，避免未执行的筛选接管翻页
  await employeeGridApi.query({ employeeQuery });
}

/** 搜索按钮操作 */
async function handleQuery() {
  await loadEmployees();
}

/** 重置按钮操作 */
async function resetQuery() {
  await searchFormApi.reset();
  await searchFormApi.setValues({ sent: false });
  await loadEmployees();
}

/** 发送工资条 */
async function submitForm(all: boolean) {
  const allQuery = all ? employeeQueryApplied.value : undefined;
  if (
    !monthRecordId.value ||
    !sendTemplate.value ||
    (all && !canSendAll.value) ||
    (!all && selectedEmployeeIds.value.length === 0)
  ) {
    message.warning('请选择发放员工');
    return;
  }
  sendLoading.value = true;
  try {
    await sendSalarySlip({
      all,
      deptId: allQuery?.deptId,
      employeeIds: all ? undefined : selectedEmployeeIds.value,
      hideEmpty: Boolean(sendTemplate.value.hideEmpty),
      monthRecordId: monthRecordId.value,
      options: templateEditorRef.value?.getNormalizedOptions() || [],
      search: allQuery?.search,
      sent: allQuery?.sent,
    });
    message.success('发放成功');
    await modalApi.close();
    emit('success');
  } finally {
    sendLoading.value = false;
  }
}

/** 模板保存成功后刷新 */
async function handleTemplateSuccess(id: number) {
  await loadTemplates(id);
}

/** 另存为工资条模板 */
async function handleSaveAsTemplate() {
  if (!sendTemplate.value) {
    return;
  }
  let result: string | undefined;
  try {
    result = await prompt({
      content: '请输入新模板名称',
      title: '另存为模板',
    });
  } catch {
    return;
  }
  const name = result?.trim();
  if (!name) {
    message.warning('模板名称不能为空');
    return;
  }
  if (name.length > 64) {
    message.warning('模板名称不能超过 64 个字符');
    return;
  }
  const id = await createSalarySlipTemplate({
    hideEmpty: Boolean(sendTemplate.value.hideEmpty),
    name,
    options: templateEditorRef.value?.getNormalizedOptions() || [],
  });
  message.success('创建成功');
  await loadTemplates(id);
}

/** 删除工资条模板 */
async function handleDeleteTemplate(id?: number) {
  if (!id) {
    return;
  }
  try {
    await confirm({ content: '确认删除该工资条模板吗？', title: '删除确认' });
  } catch {
    return;
  }
  await deleteSalarySlipTemplate(id);
  message.success('删除成功');
  await loadTemplates();
}
</script>

<template>
  <Modal class="w-[1180px]">
    <Steps
      :current="currentStep"
      class="mx-auto mb-6 max-w-[680px]"
      label-placement="vertical"
    >
      <Steps.Step title="设置工资条模板" />
      <Steps.Step title="选择发放员工" />
    </Steps>

    <Spin :spinning="templateLoading">
      <div v-show="currentStep === 0">
        <div
          class="mb-4 grid grid-cols-1 items-center gap-x-3 gap-y-2 sm:grid-cols-[100px_minmax(0,1fr)] sm:gap-y-4"
        >
          <span class="text-muted-foreground sm:text-right">工资条模板</span>
          <div class="flex flex-wrap items-center gap-3">
            <Select
              v-model:value="selectedTemplateId"
              :options="
                templateList.map((template) => ({
                  label: template.name,
                  value: template.id,
                }))
              "
              allow-clear
              class="min-w-[min(240px,100%)] flex-1"
              placeholder="请选择工资条模板"
              show-search
              @change="handleTemplateChange"
            />
            <Button
              v-access:code="['hrm:salary:slip:update']"
              type="primary"
              @click="templateFormModalApi.setData({}).open()"
            >
              新增模板
            </Button>
            <Button
              v-access:code="['hrm:salary:slip:update']"
              :disabled="!selectedTemplate || selectedTemplate.defaultStatus"
              @click="
                templateFormModalApi.setData({ id: selectedTemplateId }).open()
              "
            >
              编辑模板
            </Button>
            <Button
              v-access:code="['hrm:salary:slip:delete']"
              :disabled="!selectedTemplate || selectedTemplate.defaultStatus"
              danger
              @click="handleDeleteTemplate(selectedTemplateId)"
            >
              删除模板
            </Button>
          </div>
        </div>
        <Empty
          v-if="!sendTemplate"
          description="暂无工资条模板，请先新增模板"
        />
        <template v-else>
          <div
            class="mb-4 grid grid-cols-1 items-center gap-x-3 gap-y-2 sm:grid-cols-[100px_minmax(0,1fr)]"
          >
            <span class="text-muted-foreground sm:text-right">隐藏空项</span>
            <Switch
              v-model:checked="sendTemplate.hideEmpty"
              checked-children="隐藏金额为空的工资项"
              class="justify-self-start"
              un-checked-children="保留全部工资项"
            />
          </div>
          <div class="mb-2 text-sm font-medium">模板明细</div>
          <TemplateOptionEditor
            ref="templateEditorRef"
            v-model="sendTemplate.options"
            :max-height="320"
          >
            <template #actions>
              <Button
                v-access:code="['hrm:salary:slip:update']"
                @click="handleSaveAsTemplate"
              >
                另存为模板
              </Button>
            </template>
          </TemplateOptionEditor>
        </template>
      </div>
    </Spin>

    <Spin :spinning="sendLoading">
      <div v-show="currentStep === 1">
        <SearchForm class="mb-4" />
        <div class="mb-4 flex gap-2">
          <Button @click="handleQuery">搜索</Button>
          <Button @click="resetQuery">重置</Button>
        </div>
        <EmployeeGrid class="w-full" />
      </div>
    </Spin>

    <div
      class="mt-6 flex flex-wrap items-center justify-end gap-3 border-t pt-4"
    >
      <template v-if="currentStep === 0">
        <Button type="primary" @click="handleNextStep">下一步</Button>
      </template>
      <template v-else>
        <span class="mr-3 text-muted-foreground">
          已选 {{ selectedEmployeeIds.length }} 人
        </span>
        <Button @click="currentStep = 0">上一步</Button>
        <Button
          :loading="sendLoading"
          type="primary"
          @click="submitForm(false)"
        >
          发放已选员工
        </Button>
        <Button
          :disabled="!canSendAll"
          :loading="sendLoading"
          type="primary"
          @click="submitForm(true)"
        >
          全部发放
        </Button>
      </template>
      <Button @click="modalApi.close()">取消</Button>
    </div>

    <TemplateFormModal @success="handleTemplateSuccess" />
  </Modal>
</template>
