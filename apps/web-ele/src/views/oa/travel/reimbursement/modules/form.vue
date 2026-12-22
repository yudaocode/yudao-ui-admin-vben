<!-- 差旅报销新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus';

import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { OaTravelApplyRespVO } from '#/api/oa/travel/apply';
import type {
  OaTravelReimbursementItem,
  OaTravelReimbursementRespVO,
} from '#/api/oa/travel/reimbursement';

import { computed, nextTick, reactive, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import { BpmProcessInstanceStatus, DICT_TYPE } from '@vben/constants';
import { getIntDictOptions } from '@vben/hooks';
import { IconifyIcon } from '@vben/icons';
import { formatFenToYuan, yuanToFen } from '@vben/utils';

import dayjs from 'dayjs';
import {
  ElButton,
  ElCol,
  ElDatePicker,
  ElForm,
  ElFormItem,
  ElInput,
  ElInputNumber,
  ElMessage,
  ElOption,
  ElRow,
  ElSelect,
} from 'element-plus';

import { useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  createTravelReimbursement,
  getTravelReimbursement,
  updateTravelReimbursement,
} from '#/api/oa/travel/reimbursement';
import { FileUpload } from '#/components/upload';
import { $t } from '#/locales';
import { ApplySelectModal } from '#/views/oa/travel/apply/components';

import { useItemGridColumns } from '../data';

defineOptions({ name: 'OaTravelReimbursementForm' });

const emit = defineEmits<{
  success: [];
}>();

const formRef = ref<FormInstance>();
const formLoading = ref(false);
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}差旅报销`);
const formData = ref<OaTravelReimbursementRespVO>(createDefaultFormData()); // 单据
const formRules = reactive({
  reason: [{ required: true, message: '出差事由不能为空', trigger: 'blur' }],
  startTime: [
    { required: true, message: '开始日期不能为空', trigger: 'change' },
  ],
  endTime: [{ required: true, message: '结束日期不能为空', trigger: 'change' }],
  fileUrls: [
    {
      type: 'array',
      required: true,
      message: '请上传报销附件',
      trigger: 'change',
    },
  ],
});

const days = computed(() => {
  if (!formData.value.startTime || !formData.value.endTime) {
    return undefined;
  }
  return Math.ceil(
    dayjs(Number(formData.value.endTime)).diff(
      dayjs(Number(formData.value.startTime)),
      'hour',
      true,
    ) / 24,
  );
}); // 按经过的时长计算天数，以 24 小时为一天，向上取整

const totalPrice = computed(() => {
  const totalFen = formData.value.items.reduce(
    (sum, item) => sum + yuanToFen(item.price ?? 0),
    0,
  );
  return formatFenToYuan(totalFen);
}); // 报销总金额，最终以服务端计算结果为准

const [ApplySelect, applySelectModalApi] = useVbenModal({
  connectedComponent: ApplySelectModal,
  destroyOnClose: true,
});

/** 打开关联出差申请选择弹窗 */
function openApplySelect() {
  applySelectModalApi.setData({ id: formData.value.travelApplyId }).open();
}

/** 选择关联单据，仅带入事由及出差日期，仍允许独立修改 */
function handleApplySelect(apply: OaTravelApplyRespVO) {
  formData.value.travelApplyId = apply.id;
  formData.value.travelApplyNo = apply.no;
  formData.value.reason = apply.reason;
  formData.value.startTime = apply.startTime;
  formData.value.endTime = apply.endTime;
}

const [ItemGrid, itemGridApi] = useVbenVxeGrid({
  gridOptions: {
    border: true,
    columns: useItemGridColumns(),
    maxHeight: 360,
    minHeight: 180,
    pagerConfig: { enabled: false },
    rowConfig: { isHover: true },
    toolbarConfig: { enabled: false },
    showFooter: true,
    footerMethod({ columns }) {
      // 费用表合计，与单据头部使用同一金额
      return [
        columns.map((column, index) => {
          if (index === 0) {
            return '合计';
          }
          return column.field === 'price' ? totalPrice.value : '';
        }),
      ];
    },
  } as VxeTableGridOptions<OaTravelReimbursementItem>,
});

/** 新增费用明细 */
async function addItem() {
  formData.value.items.push({});
  await reloadItems();
}

/** 删除费用明细 */
async function deleteItem(index: number) {
  formData.value.items.splice(index, 1);
  await reloadItems();
}

/** 刷新费用明细表格 */
async function reloadItems() {
  await nextTick();
  await itemGridApi.grid?.reloadData(formData.value.items);
}

/** 构造默认单据 */
function createDefaultFormData(): OaTravelReimbursementRespVO {
  return {
    status: BpmProcessInstanceStatus.NOT_START,
    items: [],
    fileUrls: [],
  };
}

/** 重置表单，避免再次新增时带入上次单据 */
function resetForm() {
  formData.value = createDefaultFormData();
  formRef.value?.clearValidate();
}

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    // 1. 校验表单及明细
    const valid = await formRef.value?.validate(() => undefined);
    if (!valid) {
      return;
    }
    if (formData.value.items.length === 0) {
      ElMessage.warning('请添加费用明细');
      return;
    }
    if (
      formData.value.items.some(
        (item) => item.price === undefined || item.price === null,
      )
    ) {
      ElMessage.warning('请填写每行费用金额');
      return;
    }
    // 2. 保存单据，审批由列表发起
    modalApi.lock();
    try {
      formLoading.value = true;
      if (formData.value.id) {
        await updateTravelReimbursement(formData.value);
      } else {
        formData.value.id = await createTravelReimbursement(formData.value);
      }
      ElMessage.success($t('ui.actionMessage.operationSuccess'));
      await modalApi.close();
      emit('success');
    } finally {
      formLoading.value = false;
      modalApi.unlock();
    }
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      resetForm();
      return;
    }
    resetForm();
    // 修改时，加载单据及明细
    const data = modalApi.getData() as { id?: number };
    if (!data?.id) {
      await reloadItems();
      return;
    }
    modalApi.lock();
    try {
      formLoading.value = true;
      formData.value = await getTravelReimbursement(data.id);
      formData.value.items ||= [];
      formData.value.fileUrls ||= [];
      await reloadItems();
    } catch (error) {
      await modalApi.close();
      throw error;
    } finally {
      formLoading.value = false;
      modalApi.unlock();
    }
  },
});
</script>

<template>
  <Modal :title="title" class="w-[1200px]">
    <ElForm
      ref="formRef"
      :model="formData"
      :rules="formRules"
      class="mx-4"
      label-width="100px"
    >
      <ElRow :gutter="20">
        <ElCol :span="6">
          <ElFormItem label="关联出差申请" prop="travelApplyId">
            <ElInput
              :model-value="formData.travelApplyNo"
              placeholder="请选择出差申请单（可选）"
              readonly
              @click="openApplySelect"
            >
              <template #suffix>
                <IconifyIcon class="size-4" icon="lucide:search" />
              </template>
            </ElInput>
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElFormItem label="出差事由" prop="reason">
        <ElInput
          v-model="formData.reason"
          :rows="2"
          placeholder="请输入出差事由"
          type="textarea"
        />
      </ElFormItem>
      <ElRow :gutter="20">
        <ElCol :span="12">
          <ElFormItem label="开始日期" prop="startTime">
            <ElDatePicker
              v-model="formData.startTime"
              class="!w-full"
              placeholder="请选择开始日期"
              type="datetime"
              value-format="x"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="结束日期" prop="endTime">
            <ElDatePicker
              v-model="formData.endTime"
              class="!w-full"
              placeholder="请选择结束日期"
              type="datetime"
              value-format="x"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="出差天数">
            <ElInput :model-value="days" disabled placeholder="自动计算">
              <template #append>天</template>
            </ElInput>
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="报销总金额">
            <ElInput :model-value="totalPrice" disabled placeholder="自动汇总">
              <template #append>元</template>
            </ElInput>
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElFormItem label="备注" prop="remark">
        <ElInput
          v-model="formData.remark"
          :rows="2"
          placeholder="请输入备注"
          type="textarea"
        />
      </ElFormItem>
      <ElFormItem label="附件" prop="fileUrls">
        <FileUpload v-model="formData.fileUrls" :max-number="5" :max-size="5" />
      </ElFormItem>

      <div class="mb-3 mt-5 flex items-center justify-between">
        <span class="font-bold">费用明细</span>
        <ElButton plain type="primary" @click="addItem">添加费用</ElButton>
      </div>
      <ItemGrid class="w-full">
        <template #priceHeader>
          <span class="mr-1 text-red-500">*</span>
          金额(元)
        </template>
        <template #expenseType="{ row }">
          <ElSelect
            v-model="row.expenseType"
            class="!w-full"
            clearable
            placeholder="请选择费用类型"
          >
            <ElOption
              v-for="item in getIntDictOptions(DICT_TYPE.OA_EXPENSE_TYPE)"
              :key="String(item.value)"
              :label="item.label"
              :value="item.value"
            />
          </ElSelect>
        </template>
        <template #expenseTime="{ row }">
          <ElDatePicker
            v-model="row.expenseTime"
            class="!w-full"
            placeholder="请选择发生日期"
            type="date"
            value-format="x"
          />
        </template>
        <template #departureCity="{ row }">
          <ElInput v-model="row.departureCity" placeholder="请输入出发地" />
        </template>
        <template #arrivalCity="{ row }">
          <ElInput v-model="row.arrivalCity" placeholder="请输入到达地" />
        </template>
        <template #price="{ row }">
          <ElInputNumber
            v-model="row.price"
            class="!w-full"
            controls-position="right"
            :min="0"
            :precision="2"
          />
        </template>
        <template #description="{ row }">
          <ElInput v-model="row.description" placeholder="请输入费用说明" />
        </template>
        <template #itemActions="{ rowIndex }">
          <ElButton link type="danger" @click="deleteItem(rowIndex)">
            删除
          </ElButton>
        </template>
      </ItemGrid>
    </ElForm>

    <ApplySelect @select="handleApplySelect" />
  </Modal>
</template>
