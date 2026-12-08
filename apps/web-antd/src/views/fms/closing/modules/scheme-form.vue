<script lang="ts" setup>
import type { TableColumnsType } from 'ant-design-vue';

import type {
  FmsClosingSchemeRespVO,
  FmsClosingSchemeSaveReqVO,
  FmsClosingSchemeSubjectRuleRespVO,
  FmsClosingSchemeSubjectRuleSaveReqVO,
} from '#/api/fms/closing/scheme';
import type { FmsClosingTemplateRespVO } from '#/api/fms/closing/template';
import type { FmsSubjectRespVO } from '#/api/fms/config/subject';
import type { FmsVoucherWordRespVO } from '#/api/fms/config/voucher-word';

import { computed, ref } from 'vue';

import { confirm, useVbenModal } from '@vben/common-ui';
import { IconifyIcon } from '@vben/icons';

import {
  Button,
  Input,
  InputNumber,
  message,
  Select,
  Table,
} from 'ant-design-vue';

import { useVbenForm } from '#/adapter/form';
import {
  createClosingScheme,
  deleteClosingScheme,
  updateClosingScheme,
} from '#/api/fms/closing/scheme';
import { FmsSubjectSelect } from '#/views/fms/config/subject/components';
import {
  FMS_CLOSING_TIME_TYPE,
  FMS_DEBIT_CREDIT_DIRECTION,
  FMS_FORMULA_RULE,
} from '#/views/fms/utils/constants';

import { useSchemeFormSchema } from '../data';

defineOptions({ name: 'FmsClosingSchemeForm' });

const emit = defineEmits(['success']);

/** 弹窗数据 */
interface SchemeFormData {
  accountSetId: number; // 账套编号
  subjects: FmsSubjectRespVO[]; // 末级科目列表
  voucherWords: FmsVoucherWordRespVO[]; // 凭证字列表
  scheme?: FmsClosingSchemeRespVO; // 编辑的结账方案
  template?: FmsClosingTemplateRespVO; // 选用的结账模板
}

/** 凭证分录规则行 */
interface SubjectRuleRow extends FmsClosingSchemeSubjectRuleRespVO {
  rowKey: number; // 行标识
}

const modalData = ref<SchemeFormData>(); // 弹窗数据
const submitting = ref(false); // 表单的提交中
const schemeId = ref<number>(); // 编辑的方案编号
const subjectRules = ref<SubjectRuleRow[]>([]); // 凭证分录规则
let ruleKeySeed = 0; // 分录规则行标识种子

const getTitle = computed(() =>
  schemeId.value ? '编辑期末结转方案' : '新增期末结转方案',
);

// 借贷方向选项
const directionOptions = [
  { label: '借', value: FMS_DEBIT_CREDIT_DIRECTION.DEBIT },
  { label: '贷', value: FMS_DEBIT_CREDIT_DIRECTION.CREDIT },
];

// 凭证分录规则列
const ruleColumns: TableColumnsType = [
  { title: '摘要', dataIndex: 'digest', minWidth: 180 },
  { title: '借/贷', dataIndex: 'direction', width: 105 },
  { title: '科目', dataIndex: 'subjectId', minWidth: 280 },
  { title: '金额比例%', dataIndex: 'amountRatio', width: 130 },
  { title: '操作', key: 'action', align: 'center', width: 70 },
];

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    labelWidth: 100,
  },
  layout: 'horizontal',
  schema: [],
  showDefaultActions: false,
  wrapperClass: 'grid-cols-2',
});

const [Modal, modalApi] = useVbenModal({
  showCancelButton: false,
  showConfirmButton: false,
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      modalData.value = undefined;
      schemeId.value = undefined;
      subjectRules.value = [];
      return;
    }
    const data = modalApi.getData() as SchemeFormData;
    if (!data) return;
    modalData.value = data;
    schemeId.value = undefined;
    subjectRules.value = [];
    await formApi.setState({
      schema: useSchemeFormSchema(data.subjects, data.voucherWords),
    });

    // 回显方案或模板，否则使用默认值
    const defaultVoucherWordId =
      data.voucherWords.find((item) => item.defaultStatus)?.id ||
      data.voucherWords[0]?.id;
    if (data.scheme) {
      schemeId.value = data.scheme.id;
      subjectRules.value = data.scheme.subjects.map((item) => ({
        ...item,
        rowKey: ++ruleKeySeed,
      }));
      await formApi.setValues({
        name: data.scheme.name,
        periodEnd: data.scheme.periodEnd,
        subjectId: data.scheme.subjectId,
        formulaRule: data.scheme.formulaRule,
        timeType: data.scheme.timeType,
        voucherWordId: data.scheme.voucherWordId,
      });
    } else if (data.template) {
      subjectRules.value = data.template.subjects.map((item) => ({
        ...item,
        rowKey: ++ruleKeySeed,
      }));
      await formApi.setValues({
        name: data.template.name,
        periodEnd: data.template.periodEnd,
        subjectId: data.template.subjectId,
        formulaRule: data.template.formulaRule ?? FMS_FORMULA_RULE.BALANCE,
        timeType: data.template.timeType ?? FMS_CLOSING_TIME_TYPE.PERIOD_END,
        voucherWordId: defaultVoucherWordId,
      });
    } else {
      await formApi.setValues({
        name: '',
        periodEnd: true,
        subjectId: undefined,
        formulaRule: FMS_FORMULA_RULE.BALANCE,
        timeType: FMS_CLOSING_TIME_TYPE.PERIOD_END,
        voucherWordId: defaultVoucherWordId,
      });
      await addSubjectRule(FMS_DEBIT_CREDIT_DIRECTION.DEBIT);
      await addSubjectRule(FMS_DEBIT_CREDIT_DIRECTION.CREDIT);
    }
  },
});

/** 添加凭证分录规则 */
async function addSubjectRule(
  direction: number = FMS_DEBIT_CREDIT_DIRECTION.DEBIT,
) {
  const values = await formApi.getValues();
  subjectRules.value.push({
    subjectId: undefined,
    digest: values.name || '期末结转',
    direction,
    amountRatio: 100,
    rowKey: ++ruleKeySeed,
  });
}

/** 删除凭证分录规则 */
function removeSubjectRule(rowKey: number) {
  subjectRules.value = subjectRules.value.filter(
    (item) => item.rowKey !== rowKey,
  );
}

/** 校验凭证分录规则，返回错误提示 */
function validateSubjectRules() {
  if (
    subjectRules.value.length < 2 ||
    subjectRules.value.some((item) => !item.digest || !item.subjectId)
  ) {
    return '请完整填写至少两条凭证分录规则';
  }
  const debitRatio = subjectRules.value
    .filter((item) => item.direction === FMS_DEBIT_CREDIT_DIRECTION.DEBIT)
    .reduce((sum, item) => sum + Number(item.amountRatio), 0);
  const creditRatio = subjectRules.value
    .filter((item) => item.direction === FMS_DEBIT_CREDIT_DIRECTION.CREDIT)
    .reduce((sum, item) => sum + Number(item.amountRatio), 0);
  if (
    Math.abs(debitRatio - 100) > 0.001 ||
    Math.abs(creditRatio - 100) > 0.001
  ) {
    return '借方和贷方的金额比例需要分别等于 100%';
  }
  return '';
}

/** 提交表单 */
async function handleSubmit() {
  const { valid } = await formApi.validate();
  if (!valid || !modalData.value) return;
  const ruleError = validateSubjectRules();
  if (ruleError) {
    message.warning(ruleError);
    return;
  }
  const values = await formApi.getValues();
  const data: FmsClosingSchemeSaveReqVO = {
    id: schemeId.value,
    accountSetId: modalData.value.accountSetId,
    name: values.name,
    periodEnd: values.periodEnd ?? true,
    subjectId: values.subjectId,
    formulaRule: values.formulaRule,
    timeType: values.timeType,
    voucherWordId: values.voucherWordId,
    // 分录规则已通过 validateSubjectRules 校验，科目均已选择
    subjects: subjectRules.value.map(
      ({ digest, direction, amountRatio, subjectId, subjectCode }) => ({
        digest,
        direction,
        amountRatio,
        subjectId,
        subjectCode,
      }),
    ) as FmsClosingSchemeSubjectRuleSaveReqVO[],
  };
  submitting.value = true;
  try {
    if (data.id) {
      await updateClosingScheme(data);
      message.success('修改成功');
    } else {
      await createClosingScheme(data);
      message.success('创建成功');
    }
    await modalApi.close();
    emit('success');
  } finally {
    submitting.value = false;
  }
}

/** 删除结账方案 */
async function handleDelete() {
  if (!schemeId.value || !modalData.value) return;
  try {
    await confirm('确认删除该结账方案吗？');
  } catch {
    return;
  }
  await deleteClosingScheme(modalData.value.accountSetId, schemeId.value);
  message.success('删除成功');
  await modalApi.close();
  emit('success');
}
</script>

<template>
  <Modal :title="getTitle" class="w-[920px]">
    <Form class="mx-4" />

    <!-- 凭证分录规则 -->
    <div class="mb-2.5 flex items-center justify-between">
      <span class="font-semibold">凭证分录规则</span>
      <Button type="link" @click="addSubjectRule()">
        <IconifyIcon class="mr-1" icon="lucide:plus" />添加分录
      </Button>
    </div>
    <Table
      bordered
      :columns="ruleColumns"
      :data-source="subjectRules"
      :pagination="false"
      :scroll="{ y: 360 }"
      row-key="rowKey"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.dataIndex === 'digest'">
          <Input v-model:value="record.digest" placeholder="请输入摘要" />
        </template>
        <template v-else-if="column.dataIndex === 'direction'">
          <Select
            v-model:value="record.direction"
            :options="directionOptions"
            class="w-full"
          />
        </template>
        <template v-else-if="column.dataIndex === 'subjectId'">
          <FmsSubjectSelect
            v-model="record.subjectId"
            :options="modalData?.subjects || []"
          />
        </template>
        <template v-else-if="column.dataIndex === 'amountRatio'">
          <InputNumber
            v-model:value="record.amountRatio"
            :controls="false"
            :max="100"
            :min="0.01"
            :precision="2"
            class="!w-full"
          />
        </template>
        <template v-else-if="column.key === 'action'">
          <Button
            danger
            size="small"
            type="link"
            @click="removeSubjectRule(record.rowKey)"
          >
            删除
          </Button>
        </template>
      </template>
    </Table>
    <div class="mt-2.5 text-sm text-muted-foreground">
      借方和贷方的金额比例需要分别等于 100%，科目规则随方案保存为 JSON
    </div>

    <template #footer>
      <div class="flex justify-between">
        <Button v-if="schemeId" danger type="link" @click="handleDelete">
          删除方案
        </Button>
        <span v-else></span>
        <div class="flex gap-2">
          <Button type="primary" :loading="submitting" @click="handleSubmit">
            确定
          </Button>
          <Button @click="modalApi.close()">取消</Button>
        </div>
      </div>
    </template>
  </Modal>
</template>
