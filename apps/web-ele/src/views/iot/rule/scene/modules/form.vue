<!-- 场景联动新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus';

import type {
  IotSceneRuleAction,
  IotSceneRuleRespVO,
  IotSceneRuleSaveReqVO,
  IotSceneRuleTrigger,
} from '#/api/iot/rule/scene';

import { computed, nextTick, reactive, ref } from 'vue';

import { useVbenDrawer } from '@vben/common-ui';
import { CommonStatusEnum, IotRuleSceneTriggerTypeEnum } from '@vben/constants';

import { ElForm, ElMessage } from 'element-plus';

import {
  createSceneRule,
  getSceneRule,
  updateSceneRule,
} from '#/api/iot/rule/scene';
import { $t } from '#/locales';
import {
  validateSceneRuleActions,
  validateSceneRuleTriggers,
} from '#/views/iot/utils';

import ActionSection from './sections/action-section.vue';
import BasicInfoSection from './sections/basic-info-section.vue';
import TriggerSection from './sections/trigger-section.vue';

defineOptions({ name: 'IoTRuleSceneForm' });

const emit = defineEmits<{ success: [] }>();

const formRef = ref<FormInstance>();
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}场景联动`);
const formData = ref<IotSceneRuleSaveReqVO>(buildEmptyFormData());

const [Drawer, drawerApi] = useVbenDrawer({
  async onConfirm() {
    // 校验表单
    const valid = await formRef.value?.validate(() => undefined);
    if (!valid) {
      return;
    }
    const triggerError = validateSceneRuleTriggers(formData.value.triggers);
    if (triggerError) {
      ElMessage.error(triggerError);
      return;
    }
    const actionError = validateSceneRuleActions(formData.value.actions);
    if (actionError) {
      ElMessage.error(actionError);
      return;
    }
    drawerApi.lock();
    try {
      // 提交请求
      const data = { ...formData.value } as IotSceneRuleSaveReqVO;
      await (data.id ? updateSceneRule(data) : createSceneRule(data));
      await drawerApi.close();
      // 发送操作成功的事件
      emit('success');
      ElMessage.success($t('ui.actionMessage.operationSuccess'));
    } finally {
      drawerApi.unlock();
    }
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      return;
    }
    const data = drawerApi.getData() as IotSceneRuleRespVO;
    // 先用列表传入的数据立即回填，避免 await 期间表单显示空白
    formData.value = data?.id ? normalizeFormData(data) : buildEmptyFormData();
    await nextTick();
    formRef.value?.clearValidate?.();
    // 再异步拉取详情，覆盖以保证字段最新
    if (data?.id) {
      drawerApi.lock();
      try {
        const fresh = await getSceneRule(data.id);
        formData.value = normalizeFormData(fresh);
      } finally {
        drawerApi.unlock();
      }
    }
  },
});

/** 构造空白表单数据 */
function buildEmptyFormData(): IotSceneRuleSaveReqVO {
  return {
    name: '',
    description: '',
    status: CommonStatusEnum.ENABLE,
    triggers: [
      {
        type: IotRuleSceneTriggerTypeEnum.DEVICE_PROPERTY_POST,
        productId: undefined,
        deviceId: undefined,
        identifier: undefined,
        operator: undefined,
        value: undefined,
        cronExpression: undefined,
        conditionGroups: [],
      },
    ],
    actions: [],
  };
}

/** 回显时兜底，保证触发器/执行器数组不为空 */
function normalizeFormData(result: any): IotSceneRuleSaveReqVO {
  const triggers: IotSceneRuleTrigger[] = result.triggers?.length
    ? result.triggers
    : buildEmptyFormData().triggers!;
  const actions: IotSceneRuleAction[] = result.actions || [];
  return {
    ...result,
    triggers,
    actions,
  };
}

/** 触发器校验 */
function validateTriggers(_rule: any, value: any) {
  const error = validateSceneRuleTriggers(value);
  if (error) {
    return Promise.reject(new Error(error));
  }
  return Promise.resolve();
}

/** 执行器校验 */
function validateActions(_rule: any, value: any) {
  const error = validateSceneRuleActions(value);
  if (error) {
    return Promise.reject(new Error(error));
  }
  return Promise.resolve();
}

const formRules = reactive({
  name: [
    { required: true, message: '场景名称不能为空', trigger: 'blur' },
    {
      type: 'string',
      min: 1,
      max: 50,
      message: '场景名称长度应在 1-50 个字符之间',
      trigger: 'blur',
    },
  ],
  status: [{ required: true, message: '场景状态不能为空', trigger: 'change' }],
  description: [
    {
      type: 'string',
      max: 200,
      message: '场景描述不能超过 200 个字符',
      trigger: 'blur',
    },
  ],
  triggers: [
    { required: true, validator: validateTriggers, trigger: 'change' },
  ],
  actions: [{ required: true, validator: validateActions, trigger: 'change' }],
});
</script>

<template>
  <Drawer :title="title" class="w-4/5">
    <ElForm
      ref="formRef"
      :model="formData"
      :rules="formRules as any"
      class="mx-4"
      label-width="110px"
    >
      <BasicInfoSection v-model="formData" />
      <TriggerSection v-model:triggers="formData.triggers as any" />
      <ActionSection v-model:actions="formData.actions as any" />
    </ElForm>
  </Drawer>
</template>
