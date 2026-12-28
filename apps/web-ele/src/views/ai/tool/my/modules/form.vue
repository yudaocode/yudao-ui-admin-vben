<!-- 工具新增和编辑表单：保存为私有，公开、下架由管理员在控制台操作 -->
<script lang="ts" setup>
import type {
  AiToolRespVO,
  AiToolSaveReqVO,
  AiToolTestRespVO,
} from '#/api/ai/tool';

import { computed, ref, watch } from 'vue';

import { useAccess } from '@vben/access';
import { useVbenModal } from '@vben/common-ui';
import { AiScriptTypeEnum } from '@vben/constants';
import { IconifyIcon } from '@vben/icons';
import { formatMsDuration } from '@vben/utils';

import { ElAlert, ElButton, ElDivider, ElInput, ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import {
  createToolMy,
  getToolMy,
  testToolMy,
  updateToolMy,
} from '#/api/ai/tool';
import { $t } from '#/locales';

import { parseJsonObject, useFormSchema } from '../../data';

defineOptions({ name: 'AiToolForm' });

const emit = defineEmits<{ success: [] }>();

const { hasAccessByCodes } = useAccess();

const TEST_ARGUMENTS_PLACEHOLDER = `JSON 对象，如 ${JSON.stringify({ orderNo: 'A001' })}；不填按 {} 执行`;

const title = computed(() => `${formData.value?.id ? '编辑' : '新增'}工具`);
const formData = ref<AiToolRespVO>();
const scriptType = ref<number>(); // 当前脚本类型，用于切换脚本代码的说明

const testing = ref(false); // 试运行中
const testArguments = ref(''); // 试运行的入参
const testResult = ref<AiToolTestRespVO>(); // 本次打开后最近一次试运行结果

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-2',
    labelWidth: 110,
  },
  wrapperClass: 'grid-cols-2',
  layout: 'horizontal',
  schema: useFormSchema(() => scriptType.value),
  showDefaultActions: false,
  handleValuesChange: (values) => {
    scriptType.value = values.type;
  },
});

/** 试运行：按已保存的配置执行 */
async function handleTest() {
  if (testArguments.value.trim() && !parseJsonObject(testArguments.value)) {
    ElMessage.warning('入参需为合法 JSON 对象');
    return;
  }
  testResult.value = undefined;
  testing.value = true;
  try {
    testResult.value = await testToolMy(
      formData.value!.id,
      testArguments.value,
    );
  } finally {
    testing.value = false;
  }
}

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    const { valid } = await formApi.validate();
    if (!valid) {
      return;
    }
    modalApi.lock();
    try {
      const data = (await formApi.getValues()) as AiToolSaveReqVO;
      // 只提交当前脚本类型的实现字段
      if (data.type === AiScriptTypeEnum.BEAN) {
        data.scriptCode = undefined;
      } else {
        data.beanName = undefined;
      }
      // 提交请求
      await (formData.value?.id ? updateToolMy(data) : createToolMy(data));
      await modalApi.close();
      // 发送操作成功的事件
      emit('success');
      ElMessage.success($t('ui.actionMessage.operationSuccess'));
    } finally {
      modalApi.unlock();
    }
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      formData.value = undefined;
      return;
    }
    testArguments.value = '';
    testResult.value = undefined;
    const formValues = await formApi.getValues();
    scriptType.value = formValues.type;
    // 先写入入口编号，详情返回前标题即为编辑
    const data = modalApi.getData() as undefined | { id?: number };
    if (!data?.id) {
      return;
    }
    formData.value = { id: data.id } as AiToolRespVO;
    modalApi.lock();
    try {
      const tool = await getToolMy(data.id);
      if (!tool) {
        ElMessage.error('工具不存在或无权查看');
        await modalApi.close();
        return;
      }
      formData.value = tool;
      // 设置到 values：只回显表单字段
      await formApi.setValues({
        id: formData.value.id,
        code: formData.value.code,
        name: formData.value.name,
        description: formData.value.description,
        category: formData.value.category,
        type: formData.value.type,
        inputSchema: formData.value.inputSchema,
        outputSchema: formData.value.outputSchema,
        beanName: formData.value.beanName,
        scriptCode: formData.value.scriptCode,
        needConfirm: formData.value.needConfirm,
        status: formData.value.status,
        version: formData.value.version,
      });
    } catch (error) {
      await modalApi.close();
      throw error;
    } finally {
      modalApi.unlock();
    }
  },
});

watch(testing, (value) => {
  modalApi.setState({ confirmDisabled: value });
});
</script>

<template>
  <Modal :title="title" class="w-[860px]">
    <Form class="mx-4" />
    <!-- 试运行：按已保存的配置执行，需要 ai:tool:update 权限 -->
    <div
      v-if="formData?.id && hasAccessByCodes(['ai:tool:update'])"
      class="mx-4"
    >
      <ElDivider content-position="left">试运行</ElDivider>
      <div class="mb-4 flex">
        <div class="w-[110px] flex-shrink-0 pr-3 text-right leading-8">
          入参
        </div>
        <ElInput
          v-model="testArguments"
          type="textarea"
          :rows="3"
          :placeholder="TEST_ARGUMENTS_PLACEHOLDER"
          class="min-w-0 flex-1 font-mono"
        />
      </div>
      <div class="mb-2 flex">
        <div class="w-[110px] flex-shrink-0 pr-3 text-right leading-8">
          执行
        </div>
        <div class="min-w-0 flex-1">
          <ElButton :loading="testing" @click="handleTest">
            <IconifyIcon icon="lucide:play" class="mr-1" /> 试运行
          </ElButton>
          <span class="ml-3 text-xs text-muted-foreground">
            按已保存的配置执行，修改后请先保存
          </span>
          <template v-if="testResult">
            <ElAlert
              :type="testResult.success ? 'success' : 'error'"
              :title="`${testResult.success ? '执行成功' : '执行失败'}，耗时 ${formatMsDuration(testResult.elapsedMs)}`"
              :closable="false"
              show-icon
              class="mt-3"
            />
            <pre
              class="mb-0 mt-2 max-h-[240px] w-full overflow-auto whitespace-pre-wrap break-all rounded bg-muted p-2 text-xs leading-[18px]"
              >{{ testResult.result || '（空）' }}</pre>
          </template>
        </div>
      </div>
    </div>
  </Modal>
</template>
