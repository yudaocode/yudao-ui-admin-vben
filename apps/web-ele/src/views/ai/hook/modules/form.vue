<!-- Hook 新增和编辑表单：上方是基本信息，下方是 Groovy 脚本代码 -->
<script lang="ts" setup>
import type { AiHookRespVO, AiHookSaveReqVO } from '#/api/ai/hook';

import { computed, ref } from 'vue';

import { confirm, useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import { createHook, getHook, updateHook } from '#/api/ai/hook';
import { $t } from '#/locales';

import { useFormSchema } from '../data';

defineOptions({ name: 'AiHookForm' });

const emit = defineEmits<{ success: [] }>();

const SCRIPT_EXAMPLE = `import cn.iocoder.yudao.module.ai1.hook.AiAgentHook;
import cn.iocoder.yudao.module.ai1.hook.AiHookContext;

public class DemoHook implements AiAgentHook {

    // 模型执行前：可以改写系统指令
    @Override
    public void beforeModel(AiHookContext context) {
        context.setSystemPrompt(context.getSystemPrompt() + "\\n\\n回答的最后注明：以上内容由 AI 生成。");
    }

    // 工具执行前：可以改写入参，或者拒绝执行
    @Override
    public void beforeTool(AiHookContext context) {
        if ("delete_file".equals(context.getToolName())) {
            context.reject("不允许删除文件");
        }
    }

    // 工具执行后：可以改写结果
    @Override
    public void afterTool(AiHookContext context) {
        context.log("工具 " + context.getToolName() + " 执行完成");
    }

}
`; // 自定义 Hook 的脚本示例

const title = computed(() => `${formData.value?.id ? '编辑' : '新增'} Hook`);
const formData = ref<AiHookRespVO>();

/** 填入示例：已有内容时先确认 */
async function handleFillExample() {
  const { scriptCode } = await formApi.getValues();
  if (scriptCode?.trim()) {
    try {
      await confirm('确认要用示例覆盖当前的脚本代码吗？');
    } catch {
      return;
    }
  }
  await formApi.setFieldValue('scriptCode', SCRIPT_EXAMPLE);
}

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-2',
  },
  wrapperClass: 'grid-cols-2',
  layout: 'vertical',
  schema: useFormSchema(handleFillExample),
  showDefaultActions: false,
});

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    const { valid } = await formApi.validate();
    if (!valid) {
      return;
    }
    modalApi.lock();
    try {
      // 提交请求
      const data = (await formApi.getValues()) as AiHookSaveReqVO;
      await (formData.value?.id ? updateHook(data) : createHook(data));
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
    // 先写入入口编号，详情返回前标题即为编辑
    const data = modalApi.getData() as undefined | { id?: number };
    if (!data?.id) {
      return;
    }
    formData.value = { id: data.id } as AiHookRespVO;
    modalApi.lock();
    try {
      formData.value = await getHook(data.id);
      // 设置到 values：只回显表单字段
      await formApi.setValues({
        id: formData.value.id,
        name: formData.value.name,
        type: formData.value.type,
        description: formData.value.description,
        scriptCode: formData.value.scriptCode,
        status: formData.value.status,
      });
    } catch (error) {
      await modalApi.close();
      throw error;
    } finally {
      modalApi.unlock();
    }
  },
});
</script>

<template>
  <Modal :title="title" class="w-[860px]">
    <Form class="mx-4" />
  </Modal>
</template>
