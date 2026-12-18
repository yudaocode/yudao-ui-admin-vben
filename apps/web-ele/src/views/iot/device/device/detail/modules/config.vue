<!-- 设备配置 -->
<script lang="ts" setup>
import type { IotDeviceRespVO } from '#/api/iot/device/device';

import { ref, watchEffect } from 'vue';

import { useAccess } from '@vben/access';
import { JsonViewer } from '@vben/common-ui';
import { IotDeviceMessageMethodEnum } from '@vben/constants';
import { CodeEditor, MODE } from '@vben/plugins/code-editor';

import { ElAlert, ElButton, ElMessage, ElPopconfirm } from 'element-plus';

import { sendDeviceMessage, updateDevice } from '#/api/iot/device/device';

const props = defineProps<{
  device: IotDeviceRespVO;
}>();

const emit = defineEmits<{ success: [] }>();

const { hasAccessByCodes } = useAccess();

const loading = ref(false);
const pushLoading = ref(false);
const saveLoading = ref(false);
const config = ref<any>({}); // 设备配置对象，只存储 config 字段
const configString = ref(''); // 编辑中的配置 JSON 文本
const jsonError = ref(''); // 编辑中的配置 JSON 校验错误

/** 监听 props.device 的变化，只更新 config 字段 */
watchEffect(() => {
  try {
    config.value = props.device.config ? JSON.parse(props.device.config) : {};
    // 将对象转换为格式化的 JSON 字符串
    configString.value = JSON.stringify(config.value, null, 2);
  } catch {
    config.value = {};
    configString.value = '{}';
  }
});

const isEditing = ref(false);

/** 进入编辑模式 */
function enableEdit() {
  isEditing.value = true;
  // 重新同步编辑器内容
  configString.value = JSON.stringify(config.value, null, 2);
  jsonError.value = '';
}

/** 取消编辑 */
function cancelEdit() {
  try {
    config.value = props.device.config ? JSON.parse(props.device.config) : {};
    configString.value = JSON.stringify(config.value, null, 2);
  } catch {
    config.value = {};
    configString.value = '{}';
  }
  isEditing.value = false;
  jsonError.value = '';
}

/** 保存设备配置 */
async function saveConfig() {
  // 验证 JSON 格式
  try {
    config.value = JSON.parse(configString.value);
  } catch (error) {
    ElMessage.error(
      `JSON格式错误，请修正后再提交！${(error as Error).message}`,
    );
    return;
  }
  saveLoading.value = true;
  try {
    await updateDeviceConfig();
    isEditing.value = false;
  } finally {
    saveLoading.value = false;
  }
}

/** 推送设备配置 */
async function handleConfigPush() {
  pushLoading.value = true;
  try {
    // 提交请求
    await sendDeviceMessage({
      deviceId: props.device.id!,
      method: IotDeviceMessageMethodEnum.CONFIG_PUSH.method,
      params: config.value,
    });
    ElMessage.success('配置推送成功！');
  } finally {
    pushLoading.value = false;
  }
}

/** 更新设备配置 */
async function updateDeviceConfig() {
  try {
    // 提交请求
    loading.value = true;
    await updateDevice({
      id: props.device.id,
      config: JSON.stringify(config.value),
    } as IotDeviceRespVO);
    ElMessage.success('更新成功！');
    emit('success');
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <div>
    <!-- 使用说明提示 -->
    <ElAlert
      class="!mb-4"
      description="如需编辑文件，请点击下方编辑按钮"
      title="支持远程更新设备的配置文件(JSON 格式)，可以在下方编辑配置模板，对设备的系统参数、网络参数等进行远程配置。配置完成后，需点击「配置推送」按钮，设备即可进行远程配置。"
      show-icon
      :closable="false"
      type="info"
    />

    <!-- 代码视图 - 只读展示 -->
    <div
      v-if="!isEditing"
      class="h-[460px] overflow-y-auto rounded border border-border p-3"
    >
      <JsonViewer :value="config" copyable expanded />
    </div>

    <!-- 编辑器视图 - 可编辑：JSON 校验错误时禁用保存 -->
    <template v-else>
      <div class="h-[460px]">
        <CodeEditor
          v-model:value="configString"
          :mode="MODE.JSON"
          bordered
          @validate="jsonError = $event.valid ? '' : ($event.message ?? '')"
        />
      </div>
      <div v-if="jsonError" class="mt-1 text-xs text-destructive">
        JSON 格式错误：{{ jsonError }}
      </div>
    </template>

    <!-- 操作按钮 -->
    <div class="mt-4 flex justify-center gap-2">
      <ElButton v-if="isEditing" @click="cancelEdit">取消</ElButton>
      <ElButton
        v-if="isEditing && hasAccessByCodes(['iot:device:update'])"
        :disabled="!!jsonError"
        :loading="saveLoading"
        type="primary"
        @click="saveConfig"
      >
        保存
      </ElButton>
      <ElButton
        v-if="!isEditing && hasAccessByCodes(['iot:device:update'])"
        @click="enableEdit"
      >
        编辑
      </ElButton>
      <ElPopconfirm
        v-if="!isEditing && hasAccessByCodes(['iot:device:message-send'])"
        title="确定要推送配置到设备吗？此操作将远程更新设备配置。"
        @confirm="handleConfigPush"
      >
        <template #reference>
          <ElButton :loading="pushLoading" type="primary"> 配置推送 </ElButton>
        </template>
      </ElPopconfirm>
    </div>
  </div>
</template>
