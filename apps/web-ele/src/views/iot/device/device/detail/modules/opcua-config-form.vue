<!-- OPC UA 连接配置弹窗 -->
<script lang="ts" setup>
import type {
  IotDeviceOpcUaConfigRespVO,
  IotDeviceOpcUaConfigSaveReqVO,
} from '#/api/iot/device/opcua/config';

import { ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import {
  CommonStatusEnum,
  DICT_TYPE,
  OpcUaAuthTypeEnum,
  OpcUaAuthTypeOptions,
  OpcUaSecurityModeEnum,
  OpcUaSecurityModeOptions,
  OpcUaSecurityPolicyOptions,
} from '@vben/constants';
import { getIntDictOptions } from '@vben/hooks';

import { ElAlert, ElMessage } from 'element-plus';

import { useVbenForm, z } from '#/adapter/form';
import { saveDeviceOpcUaConfig } from '#/api/iot/device/opcua/config';
import { $t } from '#/locales';

const emit = defineEmits<{ success: [] }>();

const SECURITY_NONE = 'None';
const DEFAULT_SECURITY_POLICY = 'Basic256Sha256';

const deviceId = ref<number>(0);
const legacyAdjusted = ref(false); // 编辑的历史配置是否被调整为用户名认证

/** 校验端点地址：opc.tcp://主机:端口[/路径]，不能带用户信息、查询参数和片段 */
function isEndpointUrlValid(value: string) {
  const matched =
    /^opc\.tcp:\/\/(\[[0-9a-f:.]+\]|[^/@\s:?#[\]]+):(\d{1,5})(\/[^\s?#]*)?$/i.exec(
      value,
    );
  return !!matched && Number(matched[2]) >= 1 && Number(matched[2]) <= 65_535;
}

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-2',
    labelWidth: 120,
  },
  layout: 'horizontal',
  schema: [
    {
      fieldName: 'endpointUrl',
      label: '端点地址',
      component: 'Input',
      componentProps: {
        placeholder: '例如：opc.tcp://192.168.1.10:4840/server',
        maxlength: 255,
      },
      rules: z
        .string()
        .min(1, '请输入端点地址')
        .refine(
          isEndpointUrlValid,
          '端点地址必须以 opc.tcp:// 开头，并包含主机和端口，不能带查询参数和片段',
        ),
    },
    {
      fieldName: 'securityPolicy',
      label: '安全策略',
      component: 'Select',
      componentProps: {
        placeholder: '请选择安全策略',
        options: OpcUaSecurityPolicyOptions,
      },
      rules: 'selectRequired',
      defaultValue: DEFAULT_SECURITY_POLICY,
    },
    {
      fieldName: 'securityMode',
      label: '安全模式',
      component: 'Select',
      componentProps: {
        placeholder: '请选择安全模式',
        options: OpcUaSecurityModeOptions,
      },
      help: '用户名认证的口令必须加密传输，只能使用 SignAndEncrypt',
      rules: 'selectRequired',
      defaultValue: OpcUaSecurityModeEnum.SIGN_AND_ENCRYPT,
    },
    {
      fieldName: 'authType',
      label: '认证方式',
      component: 'RadioGroup',
      componentProps: {
        options: OpcUaAuthTypeOptions.filter(
          (item) => item.value === OpcUaAuthTypeEnum.USERNAME,
        ),
      },
      help: 'OPC UA Client 只支持用户名认证，不支持匿名',
      rules: 'required',
      defaultValue: OpcUaAuthTypeEnum.USERNAME,
    },
    {
      fieldName: 'credentialAlias',
      label: '凭据别名',
      component: 'Input',
      componentProps: {
        placeholder: '网关配置的凭据别名，例如：plc-reader',
        maxlength: 64,
      },
      help: '账号、口令只保存在网关本地（credentials），这里只引用别名',
      rules: z
        .string()
        .min(1, '请输入凭据别名')
        .regex(/^[\w.-]+$/, '凭据别名只能包含字母、数字、下划线、点和中划线'),
    },
    {
      fieldName: 'timeout',
      label: '请求超时(ms)',
      component: 'InputNumber',
      componentProps: {
        class: '!w-full',
        controlsPosition: 'right',
        placeholder: '请输入请求超时时间',
        min: 1000,
        max: 600_000,
        step: 1000,
      },
      rules: z.number({ message: '请输入请求超时时间' }).min(1000).max(600_000),
      defaultValue: 5000,
    },
    {
      fieldName: 'retryInterval',
      label: '重试间隔(ms)',
      component: 'InputNumber',
      componentProps: {
        class: '!w-full',
        controlsPosition: 'right',
        placeholder: '请输入重试间隔',
        min: 1000,
        max: 600_000,
        step: 1000,
      },
      rules: z.number({ message: '请输入重试间隔' }).min(1000).max(600_000),
      defaultValue: 10_000,
    },
    {
      fieldName: 'status',
      label: '状态',
      component: 'RadioGroup',
      componentProps: {
        options: getIntDictOptions(DICT_TYPE.COMMON_STATUS),
      },
      rules: z.number().default(CommonStatusEnum.ENABLE),
    },
  ],
  showDefaultActions: false,
});

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    // 校验表单
    const { valid } = await formApi.validate();
    if (!valid) {
      return;
    }
    modalApi.lock();
    try {
      // 提交请求
      const values =
        (await formApi.getValues()) as IotDeviceOpcUaConfigSaveReqVO;
      await saveDeviceOpcUaConfig({
        deviceId: deviceId.value,
        endpointUrl: values.endpointUrl,
        securityPolicy: values.securityPolicy,
        securityMode: values.securityMode,
        authType: values.authType,
        credentialAlias: values.credentialAlias,
        timeout: values.timeout,
        retryInterval: values.retryInterval,
        status: values.status,
      });
      // 关闭并提示
      await modalApi.close();
      emit('success');
      ElMessage.success($t('ui.actionMessage.operationSuccess'));
    } finally {
      modalApi.unlock();
    }
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      legacyAdjusted.value = false;
      return;
    }
    const data = modalApi.getData() as {
      config?: Partial<IotDeviceOpcUaConfigRespVO>;
      deviceId: number;
    };
    if (!data) {
      return;
    }
    deviceId.value = data.deviceId;
    const config = data.config;
    if (!config?.id) {
      return;
    }
    // 只支持用户名认证 + SignAndEncrypt，历史的匿名、None、Sign 配置回填时调整，与新增的默认值一致
    const securityPolicy =
      !config.securityPolicy || config.securityPolicy === SECURITY_NONE
        ? DEFAULT_SECURITY_POLICY
        : config.securityPolicy;
    legacyAdjusted.value =
      config.authType !== OpcUaAuthTypeEnum.USERNAME ||
      securityPolicy !== config.securityPolicy ||
      config.securityMode !== OpcUaSecurityModeEnum.SIGN_AND_ENCRYPT;
    // 设置到 values
    await formApi.setValues({
      endpointUrl: config.endpointUrl,
      securityPolicy,
      securityMode: OpcUaSecurityModeEnum.SIGN_AND_ENCRYPT,
      authType: OpcUaAuthTypeEnum.USERNAME,
      credentialAlias: config.credentialAlias,
      timeout: config.timeout,
      retryInterval: config.retryInterval,
      status: config.status,
    });
  },
});
</script>

<template>
  <Modal title="编辑 OPC UA 连接配置" class="w-[640px]">
    <ElAlert
      v-if="legacyAdjusted"
      class="mx-4 mb-4 !w-auto"
      title="原配置使用匿名认证或 None / Sign，已不受支持，已调整为用户名认证 + SignAndEncrypt，请确认凭据别名后保存"
      show-icon
      :closable="false"
      type="warning"
    />
    <Form class="mx-4" />
  </Modal>
</template>
